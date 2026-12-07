import express from 'express';
import multer from 'multer';

import { requireAuth } from '../middleware/requireAuth.js';
import { createBusinessProfile, getMyBusinessProfile, updateBusinessProfile } from '../controllers/businessProfileController.js';

const businessProfileRouter = express.Router();

businessProfileRouter.use(requireAuth);


// multer setup
// Files are kept in memory and stored in the database as data URLs: serverless
// hosts (Vercel) have no persistent disk, and the request body limit there is
// ~4.5MB in total, so each image is capped at 1MB (3 images max per request).
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype && file.mimetype.startsWith("image/")) return cb(null, true);
        cb(new Error("Only image files are allowed"));
    },
});

const imageFields = [
    {name: "logoName", maxCount:1},
    {name: "stampName", maxCount:1},
    {name: "signatureNameMeta", maxCount:1},
    {name: "logo", maxCount:1},
    {name: "stamp", maxCount:1},
    {name: "signature", maxCount:1},
];

// create
businessProfileRouter.post("/", upload.fields(imageFields), createBusinessProfile);

// to update
businessProfileRouter.put("/:id", upload.fields(imageFields), updateBusinessProfile);

businessProfileRouter.get("/me", getMyBusinessProfile);

export default businessProfileRouter;
