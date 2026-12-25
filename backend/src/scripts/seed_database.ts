import { connectDatabase, disconnectDatabase } from "../config/db_config";
import { MESSAGE_TYPES, MessageModel } from "../features/messages/message_model";
import { RoomModel } from "../features/rooms/room_model";
import { UserModel } from "../features/users/user_model";
import { USER_ROLES } from "../shared/constants/app_constants";

const DEFAULT_ROOMS = [
  {
    name: "General",
    slug: "general",
    description: "Company-wide announcements and team chat.",
  },
  {
    name: "Engineering",
    slug: "engineering",
    description: "Architecture discussions, code reviews, and deployments.",
  },
  {
    name: "AI Lab",
    slug: "ai-lab",
    description: "Prompts, experiments, and LLM discussions.",
  },
  {
    name: "Support",
    slug: "support",
    description: "Helpdesk, troubleshooting, and customer questions.",
  },
] as const;

async function ensureDemoUser(params: {
  name: string;
  email: string;
  password: string;
  role: (typeof USER_ROLES)[keyof typeof USER_ROLES];
}) {
  const existing = await UserModel.findOne({ email: params.email });
  if (existing) {
    return existing;
  }

  return UserModel.create({
    ...params,
    isEmailVerified: true,
  });
}

async function seedDatabase(): Promise<void> {
  await connectDatabase();

  try {
    const admin = await ensureDemoUser({
      name: "PalmPulse Admin",
      email: "admin@palmpulse.dev",
      password: "Admin@1234",
      role: USER_ROLES.ADMIN,
    });

    const member = await ensureDemoUser({
      name: "Demo Member",
      email: "user@palmpulse.dev",
      password: "User@1234",
      role: USER_ROLES.USER,
    });

    for (const roomDef of DEFAULT_ROOMS) {
      await RoomModel.findOneAndUpdate(
        { slug: roomDef.slug },
        {
          $setOnInsert: {
            name: roomDef.name,
            slug: roomDef.slug,
            description: roomDef.description,
            createdBy: admin._id,
            isDefault: true,
          },
        },
        { upsert: true, new: true }
      );
    }

    const existingMessageCount = await MessageModel.countDocuments();
    if (existingMessageCount === 0) {
      const generalRoom = await RoomModel.findOne({ slug: "general" })
        .select("_id slug")
        .lean();

      if (generalRoom) {
        await MessageModel.insertMany([
          {
            room: generalRoom._id,
            roomSlug: generalRoom.slug,
            sender: null,
            senderName: "System",
            content: "Welcome to PalmPulse! Real-time team chat is live.",
            type: MESSAGE_TYPES.SYSTEM,
          },
          {
            room: generalRoom._id,
            roomSlug: generalRoom.slug,
            sender: admin._id,
            senderName: admin.name,
            content: "Hey team! Feel free to jump into #engineering, #ai-lab, or #support.",
            type: MESSAGE_TYPES.TEXT,
          },
          {
            room: generalRoom._id,
            roomSlug: generalRoom.slug,
            sender: member._id,
            senderName: member.name,
            content: "Glad to be here! Everything looks super clean.",
            type: MESSAGE_TYPES.TEXT,
          },
        ]);
      }
    }

    console.info("✅ Seed complete!");
    console.info("   Admin login : admin@palmpulse.dev / Admin@1234");
    console.info("   Member login: user@palmpulse.dev  / User@1234");
    console.info(`   Rooms ready : ${DEFAULT_ROOMS.map((r) => `#${r.slug}`).join(", ")}`);
  } finally {
    await disconnectDatabase();
  }
}

seedDatabase().catch((error: unknown) => {
  console.error("[Seed] Failed:", error);
  process.exit(1);
});
