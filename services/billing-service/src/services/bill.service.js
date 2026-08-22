import Bill from "../models/bill.model.js";

const calculateAmounts = (data) => {
  const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const discount = data.discount || 0;
  const tax = data.tax || 0;
  return { subtotal, totalAmount: Math.max(0, subtotal - discount + tax) };
};

export const createBill = (data) => Bill.create({ ...data, ...calculateAmounts(data) });

export const getBills = async ({ page, limit, ...filters }) => {
  const [bills, total] = await Promise.all([
    Bill.find(filters).select("-__v").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Bill.countDocuments(filters),
  ]);
  return { bills, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
};

export const getBillById = (id) => Bill.findById(id).select("-__v").lean();
export const getBillsByField = (field, value) => Bill.find({ [field]: value }).sort({ createdAt: -1 }).lean();

export const updateBill = async (id, data) => {
  const current = await Bill.findById(id).lean();
  if (!current) return null;
  const updated = {
    ...data,
    ...calculateAmounts({
      items: data.items || current.items,
      discount: data.discount ?? current.discount,
      tax: data.tax ?? current.tax,
    }),
  };
  return Bill.findByIdAndUpdate(id, updated, { new: true, runValidators: true }).select("-__v").lean();
};

export const updateBillStatus = (id, paymentStatus) =>
  Bill.findByIdAndUpdate(id, { paymentStatus }, { new: true, runValidators: true }).select("-__v").lean();

export const deleteBill = (id) => Bill.findByIdAndDelete(id).select("-__v").lean();