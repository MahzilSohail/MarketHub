/**
 * Seed script: creates admin, sample buyer, 3 approved vendor stores, categories, and products.
 * Safe to run multiple times (uses upsert / checks existing records).
 * Run: node prisma/seed.js
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // 1. Admin User
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@marketplace.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, password: adminHash, name: 'Platform Admin', role: 'ADMIN', isEmailVerified: true },
  });

  // 2. Sample Buyer
  const buyerHash = await bcrypt.hash('Buyer@1234', 12);
  await prisma.user.upsert({
    where: { email: 'buyer@marketplace.local' },
    update: {},
    create: { email: 'buyer@marketplace.local', password: buyerHash, name: 'Ali Raza', role: 'BUYER', isEmailVerified: true },
  });

  // 3. Categories
  const categoryData = [
    { name: 'Electronics', slug: 'electronics' },
    { name: 'Audio & Gear', slug: 'audio-gear' },
    { name: 'Home & Living', slug: 'home-living' },
    { name: 'Fashion & Carry', slug: 'fashion-carry' },
  ];

  const categories = {};
  for (const c of categoryData) {
    categories[c.slug] = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
  }

  // 4. Vendors (3 distinct stores)
  const vendorHash = await bcrypt.hash('Vendor@1234', 12);
  const vendorDefs = [
    {
      email: 'techvault@marketplace.local',
      name: 'Zainab Tariq',
      businessName: 'TechVault Electronics',
      taxId: 'NTN-8841201',
      bankAccountInfo: 'PK36SCBL0000001123456702',
      description: 'Curated mechanical keyboards, smartwatches, and productivity hardware with warranty.',
    },
    {
      email: 'nordichome@marketplace.local',
      name: 'Hamza Khan',
      businessName: 'Nordic Home & Living',
      taxId: 'NTN-7721904',
      bankAccountInfo: 'PK12HABB0000004455667788',
      description: 'Minimalist desk lamps, ceramicware, and modern workspace essentials.',
    },
    {
      email: 'urbancraft@marketplace.local',
      name: 'Sara Malik',
      businessName: 'Urban Craft Studio',
      taxId: 'NTN-9910452',
      bankAccountInfo: 'PK90MEZN0000003344556611',
      description: 'Handcrafted leather sleeves, everyday backpacks, and studio accessories.',
    },
  ];

  const vendors = {};
  for (const v of vendorDefs) {
    const user = await prisma.user.upsert({
      where: { email: v.email },
      update: {},
      create: {
        email: v.email,
        password: vendorHash,
        name: v.name,
        role: 'VENDOR',
        isEmailVerified: true,
      },
    });

    vendors[v.email] = await prisma.vendorProfile.upsert({
      where: { userId: user.id },
      update: { status: 'APPROVED' },
      create: {
        userId: user.id,
        businessName: v.businessName,
        taxId: v.taxId,
        bankAccountInfo: v.bankAccountInfo,
        description: v.description,
        status: 'APPROVED',
      },
    });
  }

  // 5. Products across the 3 stores (only insert if 0 products exist)
  const existingProducts = await prisma.product.count();
  if (existingProducts === 0) {
    const products = [
      {
        vendorId: vendors['techvault@marketplace.local'].id,
        categoryId: categories['electronics'].id,
        name: 'Keychron K2 Wireless Mechanical Keyboard',
        description: 'Compact 75% wireless mechanical keyboard with tactile brown switches, aluminum frame, and Mac/Windows support.',
        priceInCents: 4000000,
        stock: 24,
        rating: 4.8,
        ratingCount: 18,
        tags: ['keyboard', 'wireless', 'mechanical'],
        images: ['https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80'],
      },
      {
        vendorId: vendors['techvault@marketplace.local'].id,
        categoryId: categories['audio-gear'].id,
        name: 'Studio ANC Wireless Headphones',
        description: 'Active noise-cancelling over-ear headphones with 40-hour battery life, USB-C fast charging, and memory foam earpads.',
        priceInCents: 7250000,
        stock: 15,
        rating: 4.9,
        ratingCount: 31,
        tags: ['headphones', 'audio', 'anc'],
        images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'],
      },
      {
        vendorId: vendors['techvault@marketplace.local'].id,
        categoryId: categories['electronics'].id,
        name: 'Chronos Minimalist Smart Watch',
        description: 'AMOLED fitness & notification smartwatch with 10-day battery, heart-rate tracking, and brushed steel bezel.',
        priceInCents: 1600000,
        stock: 19,
        rating: 4.6,
        ratingCount: 12,
        tags: ['smartwatch', 'fitness', 'wearable'],
        images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'],
      },
      {
        vendorId: vendors['nordichome@marketplace.local'].id,
        categoryId: categories['home-living'].id,
        name: 'Matte Black Architect Desk Lamp',
        description: 'Adjustable warm-to-cool LED desk lamp with weighted base and touch dimmer for home offices.',
        priceInCents: 899900,
        stock: 30,
        rating: 4.7,
        ratingCount: 9,
        tags: ['lamp', 'desk', 'lighting'],
        images: ['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80'],
      },
      {
        vendorId: vendors['nordichome@marketplace.local'].id,
        categoryId: categories['home-living'].id,
        name: 'Artisan Stoneware Pour-Over Coffee Set',
        description: 'Hand-glazed matte ceramic dripper and carafe designed for clean, balanced morning pour-over coffee.',
        priceInCents: 1500000,
        stock: 22,
        rating: 4.9,
        ratingCount: 14,
        tags: ['coffee', 'ceramic', 'kitchen'],
        images: ['https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80'],
      },
      {
        vendorId: vendors['nordichome@marketplace.local'].id,
        categoryId: categories['home-living'].id,
        name: 'Walnut Monitor & Laptop Desk Riser',
        description: 'Solid walnut desk shelf that elevates your display to ergonomic eye level with hidden cable space underneath.',
        priceInCents: 6800,
        stock: 11,
        rating: 4.5,
        ratingCount: 7,
        tags: ['desk', 'walnut', 'ergonomic'],
        images: ['https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=800&q=80'],
      },
      {
        vendorId: vendors['urbancraft@marketplace.local'].id,
        categoryId: categories['fashion-carry'].id,
        name: 'Metro Weatherproof Commuter Backpack',
        description: '18L water-resistant waxed canvas backpack with padded 16-inch laptop compartment and quick-access pockets.',
        priceInCents: 2500000,
        stock: 16,
        rating: 4.8,
        ratingCount: 22,
        tags: ['backpack', 'travel', 'laptop'],
        images: ['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80'],
      },
      {
        vendorId: vendors['urbancraft@marketplace.local'].id,
        categoryId: categories['fashion-carry'].id,
        name: 'Full-Grain Leather Laptop Sleeve (14")',
        description: 'Slim vegetable-tanned leather sleeve lined with soft merino wool felt for scratch-free protection.',
        priceInCents: 1050000,
        stock: 28,
        rating: 4.7,
        ratingCount: 15,
        tags: ['leather', 'sleeve', 'laptop'],
        images: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80'],
      },
      {
        vendorId: vendors['urbancraft@marketplace.local'].id,
        categoryId: categories['audio-gear'].id,
        name: 'Polaroid Analog Instant Camera',
        description: 'Classic instant film camera with autofocus lens, built-in flash, and USB-C rechargeable battery.',
        priceInCents: 6500000,
        stock: 8,
        rating: 4.6,
        ratingCount: 11,
        tags: ['camera', 'instant', 'retro'],
        images: ['https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80'],
      },
    ];

    await prisma.product.createMany({ data: products });
    console.log(`✅ Seeded ${products.length} products across 3 stores and 4 categories.`);
  }

  console.log('\n📋 Test Accounts:');
  console.log(`   Admin:  ${adminEmail} / ${adminPassword}`);
  console.log('   Buyer:  buyer@marketplace.local / Buyer@1234');
  console.log('   Vendor1: techvault@marketplace.local / Vendor@1234');
  console.log('   Vendor2: nordichome@marketplace.local / Vendor@1234');
  console.log('   Vendor3: urbancraft@marketplace.local / Vendor@1234');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
