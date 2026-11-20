import { getStoreBySlug, createStore } from './storeService';
import { createCategory, createProduct } from './catalogService';

export const DEMO_STORE_SLUG = 'mithila-vastra-kendra-demo';

export async function seedDemoClothingStore(ownerId: string): Promise<{
  created: boolean;
  slug: string;
}> {
  const existing = await getStoreBySlug(DEMO_STORE_SLUG);
  if (existing) {
    return { created: false, slug: existing.slug };
  }

  const store = await createStore({
    ownerId,
    storeName: 'Mithila Vastra Kendra (Demo Store)',
    slug: DEMO_STORE_SLUG,
    description:
      'Sample demonstration storefront showcasing ethnic sarees, men’s readymade kurtas, kids’ festive wear, and accessories from Sitamarhi, Bihar.',
    category: 'Clothing & Garments',
    logoUrl: '',
    bannerUrl: '',
    address: 'Station Road, Near Mahavir Mandir, Ward 14',
    city: 'Sitamarhi, Bihar',
    phone: '+91 98350 00101',
    businessHours: '10:00 AM – 8:30 PM (Mon–Sun)',
    acceptsCod: true,
    acceptsPayAtStore: true,
    isDemo: true,
  });

  const [mensCat, womensCat, kidsCat, accCat] = await Promise.all([
    createCategory({
      storeId: store.storeId,
      storeOwnerId: ownerId,
      categoryName: "Men's Clothing",
      sortOrder: 1,
    }),
    createCategory({
      storeId: store.storeId,
      storeOwnerId: ownerId,
      categoryName: "Women's Clothing",
      sortOrder: 2,
    }),
    createCategory({
      storeId: store.storeId,
      storeOwnerId: ownerId,
      categoryName: "Kids' Clothing",
      sortOrder: 3,
    }),
    createCategory({
      storeId: store.storeId,
      storeOwnerId: ownerId,
      categoryName: 'Accessories',
      sortOrder: 4,
    }),
  ]);

  const sampleProducts = [
    {
      name: 'Maithili Linen Cotton Kurta Set',
      description:
        'Breathable woven cotton-linen kurta paired with tailored churidar pajama. Ideal for festive occasions and daily comfort.',
      categoryId: mensCat.categoryId,
      categoryName: mensCat.categoryName,
      price: 1899,
      discountPrice: 1499,
      stock: 24,
      isFeatured: true,
    },
    {
      name: 'Classic Navy Oxford Formal Shirt',
      description:
        'Tailored slim-fit 100% combed cotton shirt with reinforced collar and double-stitched seams.',
      categoryId: mensCat.categoryId,
      categoryName: mensCat.categoryName,
      price: 1299,
      discountPrice: 999,
      stock: 30,
      isFeatured: false,
    },
    {
      name: 'Bhagalpuri Tussar Silk Zari Saree',
      description:
        'Authentic Bihar handloom Tussar silk saree featuring traditional woven pallu and matching unstitched blouse piece.',
      categoryId: womensCat.categoryId,
      categoryName: womensCat.categoryName,
      price: 4499,
      discountPrice: 3699,
      stock: 12,
      isFeatured: true,
    },
    {
      name: 'Chanderi Embroidered Anarkali Kurti',
      description:
        'Soft pastel Chanderi blend kurti with fine thread work and matching cotton dupatta.',
      categoryId: womensCat.categoryId,
      categoryName: womensCat.categoryName,
      price: 2199,
      discountPrice: 1749,
      stock: 18,
      isFeatured: true,
    },
    {
      name: 'Boys Festive Kurta & Nehru Jacket',
      description:
        'Two-piece cotton kurta set layered with a textured woven Nehru waistcoat for weddings and festivals.',
      categoryId: kidsCat.categoryId,
      categoryName: kidsCat.categoryName,
      price: 1499,
      discountPrice: 1199,
      stock: 20,
      isFeatured: true,
    },
    {
      name: 'Girls Cotton Patiala Suit Set',
      description:
        'Lightweight printed cotton kurti and pleated Patiala salwar designed for all-day movement.',
      categoryId: kidsCat.categoryId,
      categoryName: kidsCat.categoryName,
      price: 1199,
      discountPrice: 899,
      stock: 16,
      isFeatured: false,
    },
    {
      name: 'Handcrafted Tan Leather Ethnic Mojari',
      description:
        'Cushioned artisanal mojari footwear crafted with genuine tan leather and durable rubber sole.',
      categoryId: accCat.categoryId,
      categoryName: accCat.categoryName,
      price: 1299,
      discountPrice: 949,
      stock: 15,
      isFeatured: false,
    },
    {
      name: 'Woven Madhubani Border Cotton Stole',
      description:
        'Handloom cotton stole with fine geometric border motif, lightweight and versatile.',
      categoryId: accCat.categoryId,
      categoryName: accCat.categoryName,
      price: 699,
      discountPrice: 549,
      stock: 40,
      isFeatured: false,
    },
  ];

  await Promise.all(
    sampleProducts.map((p) =>
      createProduct({
        storeId: store.storeId,
        storeOwnerId: ownerId,
        name: p.name,
        description: p.description,
        categoryId: p.categoryId,
        categoryName: p.categoryName,
        price: p.price,
        discountPrice: p.discountPrice,
        images: [],
        stock: p.stock,
        isAvailable: true,
        isFeatured: p.isFeatured,
        isDemo: true,
      })
    )
  );

  return { created: true, slug: store.slug };
}
