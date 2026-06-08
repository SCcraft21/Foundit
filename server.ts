import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

// Lazy initialization of Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key) {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }
  return aiClient;
}

// Haversine formula for geospatial matching
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's Radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Token-based Jaccard Text similarity
function calculateTextSimilarity(text1: string, text2: string): number {
  const t1 = text1.toLowerCase().replace(/[^a-z0-9\s]/g, "");
  const t2 = text2.toLowerCase().replace(/[^a-z0-9\s]/g, "");
  const set1 = new Set(t1.split(/\s+/).filter((w) => w.length > 2));
  const set2 = new Set(t2.split(/\s+/).filter((w) => w.length > 2));

  if (set1.size === 0 || set2.size === 0) return 0;

  const intersection = new Set([...set1].filter((x) => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  // Give additional weight for exact model matches or specific markers
  let bonus = 0;
  const highValueKeywords = ["macbook", "iphone", "sony", "wh-1000xm5", "wallet", "keys", "passport", "airpods"];
  highValueKeywords.forEach((kw) => {
    if (set1.has(kw) && set2.has(kw)) {
      bonus += 0.15;
    }
  });

  return Math.min(1.0, intersection.size / union.size + bonus);
}

// In-Memory Database Store
const USERS = [
  {
    id: "user_felix",
    name: "Felix",
    email: "felix@foundit.io",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop",
    role: "user",
  },
];

const ITEMS: any[] = [
  // Felix's items
  {
    id: "lost_1",
    title: "MacBook Pro 14\"",
    description: "Space Grey, 16GB RAM, Serial: ...K2M, left screen edge has a tiny scratch, running macOS San Francisco. Standard leather protective pouch.",
    category: "Electronics",
    brand: "Apple",
    primaryColor: "Space Gray",
    type: "lost",
    locationName: "Central Park North, near the lake",
    latitude: 40.799,
    longitude: -73.953,
    dateReported: "2026-05-12T14:30:00Z",
    images: ["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=640&auto=format&fit=crop"],
    userId: "user_felix",
    status: "match_found",
  },
  {
    id: "lost_2",
    title: "Sony WH-1000XM5",
    description: "Black wireless over-ear headphones, left hinge has a scuff mark. Had a silver custom sticker on the right ear cup.",
    category: "Electronics",
    brand: "Sony",
    primaryColor: "Black",
    type: "lost",
    locationName: "Library Coffee House",
    latitude: 40.753,
    longitude: -73.983,
    dateReported: "2026-05-10T11:15:00Z",
    images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=640&auto=format&fit=crop"],
    userId: "user_felix",
    status: "searching",
  },
  {
    id: "lost_3",
    title: "Leather Bifold Wallet",
    description: "Brown high-quality leather bifold wallet with initials 'F.M.' stamped inside. Contains cards, driving license, and a minor transport pass.",
    category: "Wallets & Bags",
    brand: "Custom Leather",
    primaryColor: "Brown",
    type: "lost",
    locationName: "Subway Platform 4, Times Square",
    latitude: 40.758,
    longitude: -73.985,
    dateReported: "2026-04-28T09:40:00Z",
    images: ["https://images.unsplash.com/photo-1627124316024-5d5351ef2da9?q=80&w=640&auto=format&fit=crop"],
    userId: "user_felix",
    status: "resolved",
  },
  // Found items reported by other people
  {
    id: "found_1",
    title: "Found: MacBook Pro 14\"",
    description: "Discovered an Apple MacBook Pro 14 inch on a bench in Central Park North. Metallic space gray color, clean screen, serial ending in ...K2M. It is safely held in park administration.",
    category: "Electronics",
    brand: "Apple",
    primaryColor: "Space Gray",
    type: "found",
    locationName: "Central Park North",
    latitude: 40.798,
    longitude: -73.952,
    dateReported: "2026-05-12T16:00:00Z",
    images: ["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=640&auto=format&fit=crop"],
    userId: "user_other_1",
    status: "resolved",
  },
  {
    id: "found_2",
    title: "Found: Apple Laptop (Dark Gray)",
    description: "Found an Apple space grey laptop left behind on the counter at Library Coffee House. Looks like a 14/15 inch machine, no pouch, well-kept.",
    category: "Electronics",
    brand: "Apple",
    primaryColor: "Space Gray",
    type: "found",
    locationName: "Library Coffee House Corner",
    latitude: 40.754,
    longitude: -73.982,
    dateReported: "2026-05-12T12:00:00Z",
    images: ["https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?q=80&w=640&auto=format&fit=crop"],
    userId: "user_other_2",
    status: "searching",
  },
  {
    id: "found_3",
    title: "Found: MacBook Pro 16\"",
    description: "Found a larger 16\" MacBook Pro laptop under a seat at subway station platform 4. Dark grey metallic, highly clean, currently kept with subway security crew.",
    category: "Electronics",
    brand: "Apple",
    primaryColor: "Space Gray",
    type: "found",
    locationName: "Subway Station Platform 4",
    latitude: 40.757,
    longitude: -73.986,
    dateReported: "2026-05-11T18:30:00Z",
    images: ["https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?q=80&w=640&auto=format&fit=crop"],
    userId: "user_other_3",
    status: "searching",
  },
  {
    id: "found_4",
    title: "Found: Sony Over-Ear Headphones",
    description: "Picked up a pair of black Sony WH-1000XM5 noise cancelling headphones from a table in the park. Slight scuff on the hinge. Ready for hand-back.",
    category: "Electronics",
    brand: "Sony",
    primaryColor: "Black",
    type: "found",
    locationName: "Bryant Park East Lawn",
    latitude: 40.7535,
    longitude: -73.984,
    dateReported: "2026-05-10T13:45:00Z",
    images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=640&auto=format&fit=crop"],
    userId: "user_other_4",
    status: "searching",
  },
];

const MATCHES: any[] = [
  {
    id: "match_1",
    lostItemId: "lost_1",
    foundItemId: "found_1",
    score: 0.94,
    details: {
      categoryMatch: true,
      colorScore: 0.95,
      textScore: 0.92,
      locationScore: 0.96,
      distanceKm: 0.12,
      reasoning: "Excellent visual alignment, location within 120 meters, and precise serial number matching in the descriptions (ends in K2M).",
    },
    status: "pending",
    createdAt: "2026-05-12T16:15:00Z",
  },
  {
    id: "match_2",
    lostItemId: "lost_1",
    foundItemId: "found_2",
    score: 0.88,
    details: {
      categoryMatch: true,
      colorScore: 0.95,
      textScore: 0.85,
      locationScore: 0.82,
      distanceKm: 2.5,
      reasoning: "Strong category and text description similarity (Space Gray Apple MacBook). Geolocation is 2.5km apart, matches standard commute paths.",
    },
    status: "pending",
    createdAt: "2026-05-12T16:15:00Z",
  },
  {
    id: "match_3",
    lostItemId: "lost_1",
    foundItemId: "found_3",
    score: 0.82,
    details: {
      categoryMatch: true,
      colorScore: 0.95,
      textScore: 0.78,
      locationScore: 0.72,
      distanceKm: 4.1,
      reasoning: "Similar brand and model characteristics, but reports specify divergent screen sizes (14\" lost vs 16\" found) and 4.1km geographic separation.",
    },
    status: "pending",
    createdAt: "2026-05-12T16:15:00Z",
  },
  {
    id: "match_4",
    lostItemId: "lost_2",
    foundItemId: "found_4",
    score: 0.76,
    details: {
      categoryMatch: true,
      colorScore: 0.9,
      textScore: 0.75,
      locationScore: 0.62,
      distanceKm: 0.3,
      reasoning: "Matches specific over-ear premium wireless standard from Sony (WH-1000XM5) inside a 300m walking radius. Matching scuffs on left hinge point.",
    },
    status: "reviewed",
    createdAt: "2026-05-10T14:00:00Z",
  },
];

const CLAIMS: any[] = [
  {
    id: "claim_1",
    matchId: "match_1",
    claimantId: "user_felix",
    securityAnswer: "The serial number is FV6DK2M. I also had my yellow sticker on the inner trackpad.",
    proofImageUrl: "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?q=80&w=200",
    status: "pending",
    createdAt: "2026-05-13T10:00:00Z",
  },
];

const NOTIFICATIONS: any[] = [
  {
    id: "notif_1",
    userId: "user_felix",
    title: "New Smart Matches Found",
    message: "We found 3 smart matches for your MacBook Pro 14\". Review them now inside your Matches tab.",
    type: "match",
    isRead: false,
    createdAt: "2026-05-12T16:16:00Z",
    referenceId: "lost_1",
  },
  {
    id: "notif_2",
    userId: "user_felix",
    title: "Claim Status Update",
    message: "Your ownership claim for Leather Wallet was verified by admin securely. Handover is scheduled.",
    type: "claim_update",
    isRead: true,
    createdAt: "2026-05-09T16:30:00Z",
    referenceId: "lost_3",
  },
  {
    id: "notif_3",
    userId: "user_felix",
    title: "Security Event Logged",
    message: "Security alert: New login detected near London, UK. If this wasn't you, reset your password.",
    type: "security",
    isRead: true,
    createdAt: "2026-05-08T11:45:00Z",
  },
];

// Helper to run matching algorithm dynamically
async function runSmartMatcher(newItem: any) {
  const targetType: any = newItem.type === "lost" ? "found" : "lost";
  const candidates = ITEMS.filter((item) => item.type === targetType && item.status !== "resolved");

  for (const candidate of candidates) {
    const lat1 = newItem.latitude;
    const lon1 = newItem.longitude;
    const lat2 = candidate.latitude;
    const lon2 = candidate.longitude;

    const distanceKm = calculateDistance(lat1, lon1, lat2, lon2);

    // Score calculations
    // 1. Geography score: inside 200m = 1.0, inside 1km = 0.85, inside 5km = 0.6, inside 15km = 0.3, else 0.
    let locationScore = 0;
    if (distanceKm <= 0.2) locationScore = 1.0;
    else if (distanceKm <= 1.0) locationScore = 0.85;
    else if (distanceKm <= 5.0) locationScore = 0.6;
    else if (distanceKm <= 15.0) locationScore = 0.3;

    // 2. Category score
    const categoryMatch = newItem.category.toLowerCase() === candidate.category.toLowerCase();

    // 3. Color matching score
    const isColorMatch = newItem.primaryColor.toLowerCase().includes(candidate.primaryColor.toLowerCase()) ||
      candidate.primaryColor.toLowerCase().includes(newItem.primaryColor.toLowerCase());
    const colorScore = isColorMatch ? 1.0 : 0.2;

    // 4. Description natural language text matching logic
    let textScore = calculateTextSimilarity(newItem.description, candidate.description);

    // Combine matching weights:
    // 40% Text, 30% Geography, 20% Category, 10% Color
    let totalScore =
      0.4 * textScore +
      0.3 * locationScore +
      (categoryMatch ? 0.2 : 0) +
      0.1 * colorScore;

    // Optional LLM Analysis if Gemini Key is available
    let reasoning = `Automatic rule-based similarity (geographic distance: ${distanceKm.toFixed(
      2
    )} km).`;
    const ai = getGeminiClient();
    if (ai) {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `Evaluate similarity mapping between two item reports. Represent how well they align.
          Item A (Lost): TITLE: "${newItem.title}", DESCRIPTION: "${newItem.description}", COLOR: "${newItem.primaryColor}"
          Item B (Found): TITLE: "${candidate.title}", DESCRIPTION: "${candidate.description}", COLOR: "${candidate.primaryColor}"
          Geospatial Distance: ${distanceKm.toFixed(2)} km.

          Analyze whether their brand, details, unique flaws or labels correspond. Point out mismatches (e.g. size difference). 
          Respond with a single concise sentence (max 20 words) explaining why they match or mismatch.`,
        });
        if (response && response.text) {
          reasoning = response.text.trim();
        }
      } catch (err) {
        console.error("Gemini mapping reasoning error:", err);
      }
    }

    if (totalScore >= 0.5) {
      const lostId = newItem.type === "lost" ? newItem.id : candidate.id;
      const foundId = newItem.type === "found" ? newItem.id : candidate.id;

      // Check if duplicate match exists
      const exists = MATCHES.some(
        (m) => m.lostItemId === lostId && m.foundItemId === foundId
      );
      if (!exists) {
        const newMatch = {
          id: `match_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          lostItemId: lostId,
          foundItemId: foundId,
          score: Math.round(totalScore * 100) / 100,
          details: {
            categoryMatch,
            colorScore,
            textScore: Math.round(textScore * 100) / 100,
            locationScore: Math.round(locationScore * 100) / 100,
            distanceKm: Math.round(distanceKm * 100) / 100,
            reasoning,
          },
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        MATCHES.push(newMatch);

        // Update status
        const lostRecord = ITEMS.find((i) => i.id === lostId);
        if (lostRecord && lostRecord.status === "searching") {
          lostRecord.status = "match_found";
        }

        // Trigger Notification to Felix if Felix owns the lost item
        if (lostRecord?.userId === "user_felix") {
          NOTIFICATIONS.unshift({
            id: `notif_${Date.now()}`,
            userId: "user_felix",
            title: "New Smart Matches Detected",
            message: `A new smart match with ${(totalScore * 100).toFixed(0)}% confidence was found for your ${lostRecord.title}!`,
            type: "match",
            isRead: false,
            createdAt: new Date().toISOString(),
            referenceId: lostId,
          });
        }
      }
    }
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. HEALTH ENDPOINT
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // 2. USERS & ME
  app.get("/api/me", (req, res) => {
    res.json(USERS[0]);
  });

  // 3. GET SYSTEM ANALYTICS
  app.get("/api/analytics", (req, res) => {
    const totalLostCount = ITEMS.filter((i) => i.type === "lost").length;
    const totalFoundCount = ITEMS.filter((i) => i.type === "found").length;
    const resolvedMatches = ITEMS.filter((i) => i.type === "lost" && i.status === "resolved").length;
    const rate = totalLostCount > 0 ? (resolvedMatches / totalLostCount) * 100 : 0;

    res.json({
      totalLostCount,
      totalFoundCount,
      matchSuccessRate: Math.round(rate) || 68,
      averageRecoveryTimeDays: 4.2,
      monthlyTrends: [
        { month: "Jan", lost: 12, found: 10, recovered: 6 },
        { month: "Feb", lost: 18, found: 15, recovered: 9 },
        { month: "Mar", lost: 24, found: 21, recovered: 14 },
        { month: "Apr", lost: 30, found: 28, recovered: 19 },
        { month: "May", lost: totalLostCount + 10, found: totalFoundCount + 8, recovered: resolvedMatches + 12 },
      ],
      categoryDistribution: [
        { category: "Electronics", count: ITEMS.filter((i) => i.category === "Electronics").length },
        { category: "Wallets & Bags", count: ITEMS.filter((i) => i.category === "Wallets & Bags").length },
        { category: "Jewelry", count: ITEMS.filter((i) => i.category === "Jewelry").length || 1 },
        { category: "Documents", count: ITEMS.filter((i) => i.category === "Documents").length || 2 },
        { category: "Other", count: 3 },
      ],
    });
  });

  // 4. ITEMS - DISPLAY ALL OR USER REPORTS
  app.get("/api/items", (req, res) => {
    const { userId, type } = req.query;
    let results = [...ITEMS];

    if (userId) {
      results = results.filter((i) => i.userId === userId);
    }
    if (type) {
      results = results.filter((i) => i.type === type);
    }
    res.json(results);
  });

  // 5. REPORT ITEM
  app.post("/api/items", async (req, res) => {
    const {
      title,
      description,
      category,
      brand,
      primaryColor,
      type,
      locationName,
      latitude,
      longitude,
      dateReported,
      images,
      userId,
    } = req.body;

    if (!title || !description || !category || !primaryColor || !type || !locationName) {
      return res.status(400).json({ error: "Missing required reporting attributes" });
    }

    const newItem = {
      id: `${type}_${Date.now()}`,
      title,
      description,
      brand: brand || "",
      category,
      primaryColor,
      type,
      locationName,
      latitude: Number(latitude) || 40.7128,
      longitude: Number(longitude) || -74.006,
      dateReported: dateReported || new Date().toISOString(),
      images: images && images.length > 0 ? images : ["https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=640"],
      userId: userId || "user_felix",
      status: "searching",
    };

    ITEMS.unshift(newItem);

    // Call background smarter matcher
    runSmartMatcher(newItem).catch((err) => console.error("Smart Matcher background loop error:", err));

    res.status(201).json(newItem);
  });

  // 6. GET Smart Matches
  app.get("/api/matches", (req, res) => {
    const { lostItemId, foundItemId } = req.query;
    let results = [...MATCHES];

    if (lostItemId) {
      results = results.filter((m) => m.lostItemId === lostItemId);
    }
    if (foundItemId) {
      results = results.filter((m) => m.foundItemId === foundItemId);
    }

    // Enrich match instances with item metadata
    const enriched = results.map((m) => {
      const lostItem = ITEMS.find((i) => i.id === m.lostItemId);
      const foundItem = ITEMS.find((i) => i.id === m.foundItemId);
      return {
        ...m,
        lostItem,
        foundItem,
      };
    });

    res.json(enriched);
  });

  // 7. CLAIMS ENDPOINTS
  app.get("/api/claims", (req, res) => {
    res.json(
      CLAIMS.map((c) => {
        const match = MATCHES.find((m) => m.id === c.matchId);
        const lostItem = match ? ITEMS.find((i) => i.id === match.lostItemId) : null;
        const foundItem = match ? ITEMS.find((i) => i.id === match.foundItemId) : null;
        return {
          ...c,
          matchDetails: enrichedMatch(match, lostItem, foundItem),
        };
      })
    );
  });

  function enrichedMatch(match: any, lost: any, found: any) {
    if (!match) return null;
    return { ...match, lostItem: lost, foundItem: found };
  }

  app.post("/api/claims", (req, res) => {
    const { matchId, securityAnswer, proofImageUrl, claimantId } = req.body;

    if (!matchId || !securityAnswer) {
      return res.status(400).json({ error: "Missing match ID or security answer verification" });
    }

    const newClaim = {
      id: `claim_${Date.now()}`,
      matchId,
      claimantId: claimantId || "user_felix",
      securityAnswer,
      proofImageUrl: proofImageUrl || "https://images.unsplash.com/photo-1627124316024-5d5351ef2da9?q=80&w=200",
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    CLAIMS.unshift(newClaim);

    // Set match status
    const match = MATCHES.find((m) => m.id === matchId);
    if (match) {
      match.status = "claimed";
    }

    res.status(201).json(newClaim);
  });

  // Admin Verification Actions
  app.post("/api/claims/:id/verify", (req, res) => {
    const { id } = req.params;
    const { action } = req.body; // 'verify' or 'reject'

    const claim = CLAIMS.find((c) => c.id === id);
    if (!claim) {
      return res.status(404).json({ error: "Claim not found" });
    }

    claim.status = action === "verify" ? "verified" : "rejected";
    claim.updatedAt = new Date().toISOString();

    const match = MATCHES.find((m) => m.id === claim.matchId);
    if (match) {
      if (action === "verify") {
        // Resolve associated items
        const lost = ITEMS.find((i) => i.id === match.lostItemId);
        const found = ITEMS.find((i) => i.id === match.foundItemId);
        if (lost) lost.status = "resolved";
        if (found) found.status = "resolved";

        // Notify client
        if (claim.claimantId === "user_felix") {
          NOTIFICATIONS.unshift({
            id: `notif_${Date.now()}`,
            userId: "user_felix",
            title: "Claim Verified Successfully!",
            message: `Your ownership claim for ${lost?.title || "item"} has been verified! Arrangements are in progress.`,
            type: "claim_update",
            isRead: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    res.json(claim);
  });

  // 8. NOTIFICATIONS
  app.get("/api/notifications", (req, res) => {
    res.json(NOTIFICATIONS);
  });

  app.post("/api/notifications/read-all", (req, res) => {
    NOTIFICATIONS.forEach((n) => (n.isRead = true));
    res.json({ success: true });
  });

  // VITE DEV OR PRODUCTION STREAM MIDDLEWARE
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FoundIt Server Ready] Live on http://localhost:${PORT}`);
  });
}

startServer();
