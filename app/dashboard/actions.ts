"use server";

import { revalidatePath } from "next/cache";
import NextAuth from "next-auth";
// import { authConfig } from "@/auth.config";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/db";
import { FormEndpoint } from "@/models/FormEndpoints";
import mongoose from "mongoose";
import Razorpay from "razorpay";

// export async function createEndpoint(formData: FormData) {
//   try {
//     // const { auth } = NextAuth(authConfig);
//     const session = await auth();
    
//     if (!session?.user?.id) {
//       return { success: false, error: "Unauthenticated action deployment block." };
//     }

//     const name = formData.get("name") as string;
//     const googleAppsScriptUrl = formData.get("googleAppsScriptUrl") as string;
//     const googleSheetId = formData.get("googleSheetId") as string;
//     const rawColumns = formData.get("columns") as string;

//     if (!name || !googleAppsScriptUrl || !googleSheetId || !rawColumns) {
//       return { success: false, error: "Please fill out all standard fields." };
//     }

//     // Process comma-separated text into a clean array structure
//     const columns = rawColumns
//       .split(",")
//       .map((col) => col.trim())
//       .filter((col) => col.length > 0);

//     await dbConnect();

//     const totalActiveHooks = await FormEndpoint.countDocuments({ userId: session.user.id });
//     const userProfile = await mongoose.connection.db?.collection("users").findOne({ _id: new mongoose.Types.ObjectId(session.user.id) });
//     const currentPlan = userProfile?.plan || "FREE";

//     // 💡 Guard Limit Enforcer
//     if (currentPlan === "FREE" && totalActiveHooks >= 1) {
//       return { 
//         success: false, 
//         error: "Free tier threshold exceeded. Please upgrade to PRO to unlock unlimited connected form webhooks!" 
//       };
//     }

//     // Insert document into MongoDB Atlas
//     await FormEndpoint.create({
//       userId: session.user.id,
//       name,
//       googleSheetId,
//       googleAppsScriptUrl,
//       columns,
//     });

//     // Clear Next.js segment router cache to instantly reflect the new endpoint grid
//     revalidatePath("/dashboard");
//     return { success: true };
//   } catch (error: any) {
//     return { success: false, error: error.message || "Failed execution engine insertion." };
//   }
// }

export async function createEndpoint(payload: {
  name: string;
  googleAppsScriptUrl: string;
  columns: string[];
  dropdownOptions?: Record<string, string[]>;
}) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Unauthenticated request." };
    }

    await dbConnect();

    const totalActiveHooks = await FormEndpoint.countDocuments({ userId: session.user.id });
    const userProfile = await mongoose.connection.db
      ?.collection("users")
      .findOne({ email: session.user.email });
    const currentPlan = userProfile?.plan || "FREE";

    if (currentPlan === "FREE" && totalActiveHooks >= 1) {
      return {
        success: false,
        error: "Free tier limit reached (1 form). Upgrade to PRO for unlimited forms.",
      };
    }

    await FormEndpoint.create({
      userId: session.user.id,
      name: payload.name,
      googleAppsScriptUrl: payload.googleAppsScriptUrl,
      columns: payload.columns,
      dropdownOptions: payload.dropdownOptions || {},
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to create endpoint." };
  }
}

export async function updateEndpoint(
  endpointId: string,
  payload: {
    name: string;
    googleAppsScriptUrl: string;
    columns: string[];
    dropdownOptions?: Record<string, string[]>;
  }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Unauthenticated request." };
    }

    await dbConnect();

    const result = await FormEndpoint.updateOne(
      { _id: endpointId, userId: session.user.id },
      {
        $set: {
          name: payload.name,
          googleAppsScriptUrl: payload.googleAppsScriptUrl,
          columns: payload.columns,
          dropdownOptions: payload.dropdownOptions || {},
        },
      }
    );

    if (result.matchedCount === 0) {
      return { success: false, error: "Endpoint not found or unauthorized." };
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update endpoint." };
  }
}

export async function deleteEndpoint(endpointId: string) {
  try {
    // const { auth } = NextAuth(authConfig);
    const session = await auth();

    // 1. Guard check: Ensure the user is logged in
    if (!session?.user?.id) {
      return { success: false, error: "Unauthenticated action block." };
    }

    await dbConnect();

    // 2. Security lookup: Delete ONLY if the endpoint belongs to the logged-in user
    const result = await FormEndpoint.deleteOne({
      _id: endpointId,
      userId: session.user.id,
    });

    if (result.deletedCount === 0) {
      return { success: false, error: "Endpoint not found or unauthorized deletion request." };
    }

    // 3. Clear the router cache to update the dashboard view instantly
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to remove the endpoint." };
  }
}

export async function simulateSandboxUpgrade() {
  try {
    // const { auth } = NextAuth(authConfig);
    const session = await auth();

    if (!session?.user?.email) {
      return { success: false, error: "Unauthenticated action block." };
    }

    await dbConnect();

    // 💡 Find the active user in your MongoDB collection and change their plan to PRO
    await mongoose.connection.db?.collection("users").updateOne(
      { email: session.user.email },
      { $set: { plan: "PRO" } }
    );

    // Refresh the dashboard segments instantly to render the premium amber badge
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed sandbox database state update." };
  }
}

export async function cancelUserSubscription() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { success: false, error: "Unauthenticated request." };
    }

    await dbConnect();
    const db = mongoose.connection.db;
    const email = session.user.email.toLowerCase().trim();

    const user = await db?.collection("users").findOne({ email });
    if (!user) {
      return { success: false, error: "User record not found." };
    }

    const subId = user.razorpaySubscriptionId;

    // If a live/test Razorpay Subscription ID is stored, cancel future renewals via SDK
    if (subId && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID.replace(/\s+/g, "").trim(),
        key_secret: process.env.RAZORPAY_KEY_SECRET.replace(/\s+/g, "").trim(),
      });

      // Second argument `true` sets cancel_at_cycle_end = 1 (no future auto-debits)
      await razorpay.subscriptions.cancel(subId, true);
    }

    await db?.collection("users").updateOne(
      { _id: user._id },
      {
        $set: {
          subscriptionStatus: "cancelling",
          cancelledAt: new Date(),
          updatedAt: new Date(),
        },
      }
    );

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Unable to cancel subscription right now.",
    };
  }
}

export async function setPrimaryEndpoint(endpointId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Unauthenticated request." };
    }

    await dbConnect();

    // Unset primary on all user's sheets, then set it on the chosen sheet
    await FormEndpoint.updateMany(
      { userId: session.user.id },
      { $set: { isPrimary: false } }
    );
    await FormEndpoint.updateOne(
      { _id: endpointId, userId: session.user.id },
      { $set: { isPrimary: true } }
    );

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to switch primary sheet." };
  }
}