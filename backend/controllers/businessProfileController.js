import BusinessProfile from "../models/businessProfileModel.js";

// uploaded file (kept in memory) -> data URL stored in the profile
const toDataUrl = (file) =>
  `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;

function uploadedFilesToUrls(req) {
  const urls = {};
  if (!req.files) return urls;

  const logoArr = req.files.logoName || req.files.logo || [];
  const stampArr = req.files.stampName || req.files.stamp || [];
  const sigArr = req.files.signatureNameMeta || req.files.signature || [];

  if (logoArr[0]) urls.logoUrl = toDataUrl(logoArr[0]);
  if (stampArr[0]) urls.stampUrl = toDataUrl(stampArr[0]);
  if (sigArr[0]) urls.signatureUrl = toDataUrl(sigArr[0]);

  return urls;
}

// create a business profile
export async function createBusinessProfile(req, res) {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const body = req.body || {};

    if (!body.businessName || !String(body.businessName).trim()) {
      return res.status(400).json({
        success: false,
        message: "Business name is required",
      });
    }

    const already = await BusinessProfile.exists({ owner: userId });
    if (already) {
      return res.status(409).json({
        success: false,
        message: "A business profile already exists. Update it instead.",
      });
    }

    const fileUrls = uploadedFilesToUrls(req);

    const profile = new BusinessProfile({
      owner: userId,
      businessName: String(body.businessName).trim(),
      email: body.email || "",
      address: body.address || "",
      phone: body.phone || "",
      taxId: body.taxId || body.gst || "", // Support legacy GST field
      logoUrl: fileUrls.logoUrl || body.logoUrl || null,
      stampUrl: fileUrls.stampUrl || body.stampUrl || null,
      signatureUrl: fileUrls.signatureUrl || body.signatureUrl || null,
      signatureOwnerName: body.signatureOwnerName || "",
      signatureOwnerTitle: body.signatureOwnerTitle || "",
      defaultTaxPercent:
        body.defaultTaxPercent !== undefined ? Number(body.defaultTaxPercent) : 0,
    });

    const saved = await profile.save();
    return res.status(201).json({
      success: true,
      data: saved,
      message: "Business Profile Created",
    });
  } catch (err) {
    console.error("CreateBusiness Profile error:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
}

// to update business profile
export async function updateBusinessProfile(req, res) {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { id } = req.params;
    const body = req.body || {};
    const fileUrls = uploadedFilesToUrls(req);

    const existing = await BusinessProfile.findById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Business profile not found",
      });
    }

    if (existing.owner.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Not your profile.",
      });
    }

    const update = {};
    if (body.businessName !== undefined) {
      if (!String(body.businessName).trim()) {
        return res.status(400).json({
          success: false,
          message: "Business name is required",
        });
      }
      update.businessName = String(body.businessName).trim();
    }
    if (body.email !== undefined) update.email = body.email;
    if (body.address !== undefined) update.address = body.address;
    if (body.phone !== undefined) update.phone = body.phone;
    if (body.taxId !== undefined) update.taxId = body.taxId;
    else if (body.gst !== undefined) update.taxId = body.gst; // Support legacy GST field

    // an empty string / null from the client means "remove this image"
    if (fileUrls.logoUrl) update.logoUrl = fileUrls.logoUrl;
    else if (body.logoUrl !== undefined) update.logoUrl = body.logoUrl || null;

    if (fileUrls.stampUrl) update.stampUrl = fileUrls.stampUrl;
    else if (body.stampUrl !== undefined) update.stampUrl = body.stampUrl || null;

    if (fileUrls.signatureUrl) update.signatureUrl = fileUrls.signatureUrl;
    else if (body.signatureUrl !== undefined)
      update.signatureUrl = body.signatureUrl || null;

    if (body.signatureOwnerName !== undefined)
      update.signatureOwnerName = body.signatureOwnerName;
    if (body.signatureOwnerTitle !== undefined)
      update.signatureOwnerTitle = body.signatureOwnerTitle;
    if (body.defaultTaxPercent !== undefined)
      update.defaultTaxPercent = Number(body.defaultTaxPercent);

    const updated = await BusinessProfile.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      data: updated,
      message: "Profile updated",
    });
  } catch (err) {
    console.error("UpdateBusiness Profile error:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
}

// to get mybusiness profile
export async function getMyBusinessProfile(req, res) {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const profile = await BusinessProfile.findOne({ owner: userId }).lean();
    if (!profile) {
      // 204 must not carry a body
      return res.status(204).end();
    }

    return res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (err) {
    console.error("GetMyBusiness Profile error:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
}
