import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  // Create departments
  const depts = await Promise.all([
    prisma.department.upsert({
      where: { name: "IT" },
      update: {},
      create: { name: "IT", description: "Hardware, software, access, systems" },
    }),
    prisma.department.upsert({
      where: { name: "HR" },
      update: {},
      create: { name: "HR", description: "Leave, payroll, onboarding, conduct" },
    }),
    prisma.department.upsert({
      where: { name: "FINANCE" },
      update: {},
      create: { name: "FINANCE", description: "Expenses, invoices, reimbursements" },
    }),
    prisma.department.upsert({
      where: { name: "ADMIN" },
      update: {},
      create: { name: "ADMIN", description: "Facilities, supplies, travel" },
    }),
  ]);

  const deptMap = Object.fromEntries(depts.map((d) => [d.name, d.id]));
  const hash = (pw) => bcrypt.hash(pw, 12);

  // Create one user per role
  await prisma.user.upsert({
    where: { email: "employee@internalticketingtool.com" },
    update: {},
    create: {
      name: "Alice Employee",
      email: "employee@internalticketingtool.com",
      password: await hash("password123"),
      role: "EMPLOYEE",
    },
  });

  await prisma.user.upsert({
    where: { email: "agent@internalticketingtool.com" },
    update: {},
    create: {
      name: "Bob Agent",
      email: "agent@internalticketingtool.com",
      password: await hash("password123"),
      role: "AGENT",
      departmentId: deptMap["IT"],
    },
  });

  await prisma.user.upsert({
    where: { email: "admin@internalticketingtool.com" },
    update: {},
    create: {
      name: "Carol Admin",
      email: "admin@internalticketingtool.com",
      password: await hash("password123"),
      role: "ADMIN",
    },
  });

  console.log("✅ Seed complete. Test credentials:");
  console.log("   employee@internalticketingtool.com / password123");
  console.log("   agent@internalticketingtool.com    / password123");
  console.log("   admin@internalticketingtool.com    / password123");
}

main().catch(console.error).finally(() => prisma.$disconnect());
