import prisma from '../config/prisma.js';
import { notifyAdminLowStock } from '../services/email.service.js';

export const getProducts = async (req, res) => {
  try {
    const { platform = 'RETAIL', categorySlug, subcategorySlug, search, minPrice, maxPrice, sort, includeInactive } = req.query;

    const where = {};
    if (includeInactive !== 'true') {
      where.status = 'ACTIVE';
    }

    if (platform === 'RETAIL') {
      where.visibility = { in: ['RETAIL', 'BOTH'] };
    } else if (platform === 'B2B') {
      where.visibility = { in: ['B2B', 'BOTH'] };
    }

    if (categorySlug) {
      where.category = { slug: categorySlug };
    }

    if (subcategorySlug) {
      where.subcategory = { slug: subcategorySlug };
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
        { sku: { contains: search } },
      ];
    }

    let orderBy = { retailPrice: 'asc' };
    if (sort === 'price_high_low') {
      orderBy = { retailPrice: 'desc' };
    } else if (sort === 'recommended') {
      orderBy = { stock: 'desc' };
    } else if (sort === 'newest') {
      orderBy = { createdAt: 'desc' };
    } else if (sort === 'name') {
      orderBy = { name: 'asc' };
    }

    const products = await prisma.product.findMany({
      where,
      orderBy,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { displayOrder: 'asc' } },
        variants: true,
        pricingRules: true,
      },
    });

    return res.json({ success: true, count: products.length, products });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error fetching products', error: error.message });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        subcategory: true,
        images: { orderBy: { displayOrder: 'asc' } },
        variants: true,
        pricingRules: true,
        reviews: {
          where: { status: 'APPROVED' },
          include: { user: { select: { name: true } } },
        },
      },
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    return res.json({ success: true, product });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error fetching product detail', error: error.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const {
      categoryId,
      subcategoryId,
      name,
      slug,
      sku,
      description,
      retailPrice,
      salePrice,
      b2bPrice,
      stock,
      moq,
      visibility,
      careInstructions,
      hygieneNotice,
      images,
      variants,
      pricingRules,
    } = req.body;

    const product = await prisma.product.create({
      data: {
        categoryId,
        subcategoryId: subcategoryId || null,
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        sku,
        description,
        retailPrice: Number(retailPrice),
        salePrice: salePrice ? Number(salePrice) : null,
        b2bPrice: b2bPrice ? Number(b2bPrice) : null,
        stock: Number(stock || 0),
        moq: Number(moq || 1),
        visibility: visibility || 'BOTH',
        returnable: false,
        refundable: false,
        careInstructions,
        hygieneNotice,
        images: images && images.length > 0 ? {
          create: images.map((img, idx) => ({
            imageUrl: typeof img === 'string' ? img : img.imageUrl,
            displayOrder: idx,
          })),
        } : undefined,
        variants: variants && variants.length > 0 ? {
          create: variants.map((v) => ({
            name: v.name,
            value: v.value,
            priceAdjustment: Number(v.priceAdjustment || 0),
            stock: Number(v.stock || 0),
            sku: v.sku || `${sku}-${v.value}`,
            returnable: false,
            refundable: false,
          })),
        } : undefined,
        pricingRules: pricingRules && pricingRules.length > 0 ? {
          create: pricingRules.map((rule) => ({
            customerType: rule.customerType || 'B2B',
            minimumQuantity: Number(rule.minimumQuantity),
            price: Number(rule.price),
            discountPercentage: rule.discountPercentage ? Number(rule.discountPercentage) : null,
          })),
        } : undefined,
      },
      include: {
        images: true,
        variants: true,
        pricingRules: true,
      },
    });

    return res.status(201).json({ success: true, product });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error creating product', error: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      categoryId,
      subcategoryId,
      name,
      slug,
      sku,
      description,
      retailPrice,
      salePrice,
      b2bPrice,
      stock,
      moq,
      visibility,
      status,
      careInstructions,
      hygieneNotice,
      imageUrl,
      images,
    } = req.body;

    const existingProduct = await prisma.product.findUnique({
      where: { id },
      select: { stock: true },
    });

    const data = {};
    if (categoryId) data.categoryId = categoryId;
    if (subcategoryId !== undefined) data.subcategoryId = subcategoryId || null;
    if (name) data.name = name;
    if (slug) data.slug = slug;
    if (sku) data.sku = sku;
    if (description !== undefined) data.description = description;
    if (retailPrice !== undefined) data.retailPrice = Number(retailPrice);
    if (salePrice !== undefined) data.salePrice = salePrice ? Number(salePrice) : null;
    if (b2bPrice !== undefined) data.b2bPrice = b2bPrice ? Number(b2bPrice) : null;
    if (stock !== undefined) data.stock = Number(stock);
    if (moq !== undefined) data.moq = Number(moq);
    if (visibility) data.visibility = visibility;
    if (status) data.status = status;
    if (careInstructions !== undefined) data.careInstructions = careInstructions;
    if (hygieneNotice !== undefined) data.hygieneNotice = hygieneNotice;

    if (images && Array.isArray(images)) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      if (images.length > 0) {
        await prisma.productImage.createMany({
          data: images.map((img, idx) => ({
            productId: id,
            imageUrl: typeof img === 'string' ? img : img.imageUrl,
            displayOrder: idx,
          })),
        });
      }
    } else if (imageUrl) {
      const existingImg = await prisma.productImage.findFirst({ where: { productId: id } });
      if (existingImg) {
        await prisma.productImage.update({
          where: { id: existingImg.id },
          data: { imageUrl },
        });
      } else {
        await prisma.productImage.create({
          data: { productId: id, imageUrl, displayOrder: 0 },
        });
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data,
      include: {
        category: true,
        subcategory: true,
        images: true,
      },
    });

    if (stock !== undefined && Number(stock) <= 10 && existingProduct && existingProduct.stock > 10) {
      notifyAdminLowStock(product, existingProduct.stock);
    }

    return res.json({ success: true, product });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error updating product', error: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.product.delete({ where: { id } });
    return res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error deleting product', error: error.message });
  }
};
