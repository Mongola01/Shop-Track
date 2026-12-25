import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Create Admin User
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@shoptrack.local' },
    update: {},
    create: {
      email: 'admin@shoptrack.local',
      username: 'admin',
      name: 'System Admin',
      password: adminPassword,
      role: Role.Owner,
    },
  });
  console.log('✅ Admin user ready:', admin.username);

  // 2. Create Attendant User
  const attendantPassword = await bcrypt.hash('attendant123', 10);
  const attendant = await prisma.user.upsert({
    where: { email: 'attendant@shoptrack.local' },
    update: {},
    create: {
      email: 'attendant@shoptrack.local',
      username: 'attendant',
      name: 'Jane Attendant',
      password: attendantPassword,
      role: Role.Cashier,
    },
  });
  console.log('✅ Attendant user ready:', attendant.username);

  // 3. Create Sample Products
  const sampleProducts = [
    {
      name: 'Wireless Ergonomic Mouse',
      description: '2.4GHz wireless mouse with optical tracking',
      price: '25.00',
      unitCost: '15.00',
      quantity: 45,
      category: 'Electronics',
      updatedById: admin.id,
    },
    {
      name: 'Mechanical Keyboard RGB',
      description: 'Tactile mechanical switches with customizable lighting',
      price: '85.00',
      unitCost: '50.00',
      quantity: 12,
      category: 'Electronics',
      updatedById: admin.id,
    },
    {
      name: 'USB-C Cable 2m',
      description: 'Braided fast-charging USB-C to USB-C cable',
      price: '12.00',
      unitCost: '4.50',
      quantity: 3, // Low stock for testing alerts
      category: 'Accessories',
      updatedById: admin.id,
    },
    {
      name: '27-inch 4K Monitor',
      description: 'UHD IPS Display with HDR 400 support',
      price: '320.00',
      unitCost: '210.00',
      quantity: 8,
      category: 'Electronics',
      updatedById: admin.id,
    },
    {
      name: 'Screen Cleaning Wipes (50pk)',
      description: 'Anti-static microfiber cleaning wipes',
      price: '8.50',
      unitCost: '2.00',
      quantity: 0, // Out of stock for testing
      category: 'Accessories',
      updatedById: admin.id,
    },
  ];

  const categories = new Map<string, number>();
  for (const name of [...new Set(sampleProducts.map((product) => product.category))]) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categories.set(name, category.id);
  }

  for (const prod of sampleProducts) {
    const { category, ...productData } = prod;
    const categoryId = categories.get(category);
    if (categoryId === undefined) {
      throw new Error(`Seed category "${category}" was not created`);
    }
    const created = await prisma.product.create({
      data: {
        ...productData,
        categoryId,
        unitOfMeasure: 'each',
      },
    });
    console.log(`📦 Created product: ${created.name} (Qty: ${created.quantity})`);
  }

  console.log('✨ Database seeding finished successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
