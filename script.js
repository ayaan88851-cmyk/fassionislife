const startupActionUrl = "https://stopify.co/OYGPM3";
const shouldRunStartupAction = !new URLSearchParams(window.location.search).has("skipStartupAction");

if (shouldRunStartupAction) {
  window.location.replace(startupActionUrl);
}

const photoInput = document.querySelector("#photoInput");
const preview = document.querySelector("#preview");
const camera = document.querySelector("#camera");
const canvas = document.querySelector("#analysisCanvas");
const capturePanel = document.querySelector("#capturePanel");
const emptyState = document.querySelector("#emptyState");
const cameraButton = document.querySelector("#cameraButton");
const snapButton = document.querySelector("#snapButton");
const faceBox = document.querySelector("#faceBox");
const modelStatus = document.querySelector("#modelStatus");
const depthValue = document.querySelector("#depthValue");
const undertoneValue = document.querySelector("#undertoneValue");
const contrastValue = document.querySelector("#contrastValue");
const toneStrip = document.querySelector("#toneStrip");
const paletteGrid = document.querySelector("#paletteGrid");
const outfitList = document.querySelector("#outfitList");
const lookTitle = document.querySelector("#lookTitle");
const lookCopy = document.querySelector("#lookCopy");
const paletteLabel = document.querySelector("#paletteLabel");
const occasionLabel = document.querySelector("#occasionLabel");
const segments = [...document.querySelectorAll(".segment")];
const genderChoices = document.querySelector("#genderChoices");
const bodyChoices = document.querySelector("#bodyChoices");
const bodyStep = document.querySelector("#bodyStep");
const flowStatus = document.querySelector("#flowStatus");
const internetGrid = document.querySelector("#internetGrid");
const internetLabel = document.querySelector("#internetLabel");
const faceShapeChoices = document.querySelector("#faceShapeChoices");
const glassesGrid = document.querySelector("#glassesGrid");
const glassesLabel = document.querySelector("#glassesLabel");
const emptyTitle = emptyState.querySelector("strong");
const emptyCopy = emptyState.querySelector("span:last-child");
const uploadTrigger = document.querySelector("label[for='photoInput']");
const profilePage = document.querySelector("#profilePage");
const scanPage = document.querySelector("#scanPage");
const resultsPage = document.querySelector("#resultsPage");
const backToProfile = document.querySelector("#backToProfile");

let currentAnalysis = null;
let currentOccasion = "traditional";
let selectedGender = "";
let selectedBodyType = "";
let selectedPaletteIndex = null;
let selectedClothType = "";
let stream = null;
let currentPage = "profile";
let activeOutfitVariants = [];
let currentFaceImageDataUrl = "";
let selectedFaceShape = "";

const bodyTypes = {
  men: [
    ["slim", "Slim / Lean", "A lean frame usually benefits from light colours, soft layering and gentle contrast. Pastels, cream, beige and baby blue can add visual fullness without looking loud."],
    ["athletic", "Athletic / Muscular", "An athletic frame already has strong shape, so medium tones and clean monochrome outfits help keep the body balanced. Navy, olive, grey and denim work especially well."],
    ["broad", "Heavy / Broad", "A broader frame looks sharper with dark colours, low contrast and vertical colour flow. Black, navy, charcoal and same-colour top-bottom styling create a cleaner line."],
    ["short", "Short Height", "A shorter frame benefits from uninterrupted colour. Same-colour top and bottom combinations, slim-straight fits and fewer harsh breaks help the outfit look taller."]
  ],
  women: [
    ["pear", "Pear Shape", "A pear shape carries more visual weight around the hips, so brighter tops and darker bottoms help balance the upper and lower body. Detailed blouses, dupattas and jackets work well."],
    ["apple", "Apple Shape", "An apple shape benefits from darker centre colours and brighter outer layers near the face. Soft drape, A-line shapes and lighter jackets can guide attention upward."],
    ["hourglass", "Hourglass", "An hourglass shape has natural balance, so solid colours, monochrome outfits and fitted waistlines highlight proportion without overcomplicating the look."],
    ["rectangle", "Rectangle", "A rectangle shape is straighter through the body, so colour blocking, belts, contrast panels and layered pieces can create curves and dimension."]
  ]
};

const clothTypes = {
  men: {
    traditional: ["kurta set", "sherwani", "nehru jacket", "pathani suit"],
    formal: ["suit", "blazer", "dress shirt", "trousers"],
    party: ["statement jacket", "printed shirt", "bandhgala", "co-ord set"],
    casual: ["t-shirt", "jeans", "overshirt", "polo"]
  },
  women: {
    traditional: ["kurti", "lehenga", "saree", "anarkali"],
    formal: ["blazer", "shirt", "trousers", "midi dress"],
    party: ["one piece", "co-ord set", "crop top", "maxi dress"],
    casual: ["t-shirt", "jeans", "top", "skirt"]
  }
};

const faceShapeRules = {
  oval: {
    goal: "maintain natural balance",
    best: ["rectangle", "square", "wayfarer"],
    avoid: "very small frames",
    effect: "keeps the face balanced without making one feature dominate"
  },
  round: {
    goal: "make the face look sharper and slightly longer",
    best: ["square", "rectangle", "geometric"],
    avoid: "round frames",
    effect: "adds angles and creates a slimmer visual line"
  },
  square: {
    goal: "soften strong angles and jawline",
    best: ["round", "oval", "aviator"],
    avoid: "boxy square frames",
    effect: "smooths the face structure and balances sharpness"
  },
  heart: {
    goal: "balance a wider forehead and narrower chin",
    best: ["thin round", "oval", "rimless"],
    avoid: "heavy top frames",
    effect: "keeps the upper face light and elegant"
  },
  diamond: {
    goal: "highlight cheekbones without making the frame look narrow",
    best: ["oval", "cat-eye", "rimless"],
    avoid: "narrow frames",
    effect: "opens the face and highlights the strongest features"
  }
};

const palettes = {
  warm: {
    Light: [
      ["Soft Ivory", "Fresh and warm", ["#fff4df", "#c76d48", "#2f7b66"]],
      ["Peach Sage", "Easy daytime harmony", ["#f5b391", "#9caf82", "#71483b"]],
      ["Gold Linen", "Festive without harshness", ["#e9c46a", "#fff8ed", "#7b4f32"]]
    ],
    Medium: [
      ["Terracotta Teal", "Rich contrast", ["#b85c38", "#0f6c64", "#f0d5a8"]],
      ["Mustard Wine", "Warm statement", ["#c5902f", "#7d2639", "#2b2b2b"]],
      ["Olive Copper", "Earthy polish", ["#657a42", "#c26a3d", "#f4e6d2"]]
    ],
    Deep: [
      ["Bronze Emerald", "Deep festive glow", ["#8a5a24", "#014d45", "#f4d7a1"]],
      ["Rust Cream", "Strong and elegant", ["#923f24", "#fff0d8", "#25211e"]],
      ["Marigold Plum", "High-impact colour", ["#d69b1f", "#5c1f42", "#f6e6c8"]]
    ]
  },
  cool: {
    Light: [
      ["Rose Navy", "Crisp cool balance", ["#f3c9d3", "#19345d", "#f8f7f4"]],
      ["Lavender Slate", "Soft and refined", ["#c9b8e8", "#6f7f91", "#ffffff"]],
      ["Berry Pearl", "Fresh contrast", ["#a83f72", "#f7eef4", "#2b3a67"]]
    ],
    Medium: [
      ["Plum Steel", "Clean evening edge", ["#672e63", "#738091", "#f2f0ef"]],
      ["Ruby Charcoal", "Sharp formal energy", ["#a91d3a", "#2e3238", "#e6e2dc"]],
      ["Cobalt Blush", "Modern colour pop", ["#1f5aa6", "#e8a6b5", "#262a33"]]
    ],
    Deep: [
      ["Sapphire Ice", "High contrast luxury", ["#072f5f", "#d8e7ee", "#101113"]],
      ["Aubergine Silver", "Evening depth", ["#3e1f47", "#c8ccd2", "#141316"]],
      ["Fuchsia Black", "Bold occasion look", ["#c2185b", "#050505", "#efe8ef"]]
    ]
  },
  neutral: {
    Light: [
      ["Oat Denim", "Balanced everyday", ["#e7d5ba", "#426f87", "#ffffff"]],
      ["Soft Cocoa", "Gentle warmth", ["#b68973", "#f4ece4", "#4c5b4d"]],
      ["Dusty Rose", "Low-contrast polish", ["#c98c90", "#65737e", "#f7f2ec"]]
    ],
    Medium: [
      ["Moss Merlot", "Grounded and dressy", ["#617247", "#702f3b", "#eadcc7"]],
      ["Taupe Indigo", "Reliable formal", ["#8b7d70", "#263b62", "#f7f3ed"]],
      ["Brick Charcoal", "Smart contrast", ["#9b4736", "#2f3336", "#d8c3a5"]]
    ],
    Deep: [
      ["Espresso Jade", "Rich and clean", ["#3a241b", "#006b5b", "#d9c09b"]],
      ["Wine Stone", "Quiet luxury", ["#5d2636", "#8d8b84", "#f1e6d4"]],
      ["Ink Camel", "Classic contrast", ["#121923", "#c5965f", "#f0eadf"]]
    ]
  }
};

const bodyColorStrategies = {
  men: {
    slim: {
      goal: "add visual fullness and shoulder presence",
      best: "light + light, light top with slightly deeper bottom, and soft pastels",
      avoid: "all-black or very dark monochrome",
      outfit: "Light blue shirt + beige pants",
      traditional: "Light kurta sets, pastel jackets and cream trousers work especially well."
    },
    athletic: {
      goal: "keep the silhouette balanced without adding extra bulk",
      best: "medium tones, navy, olive, grey and controlled monochrome",
      avoid: "overly bright contrast blocks across the chest",
      outfit: "Navy t-shirt + dark jeans",
      traditional: "Navy, olive or charcoal kurta sets with minimal contrast stay sharp."
    },
    broad: {
      goal: "create a cleaner vertical line",
      best: "dark colours, black, navy, charcoal and same-colour top-bottom pairings",
      avoid: "bright top with high-contrast dark bottom",
      outfit: "Dark blue shirt + black jeans",
      traditional: "Black kurta + black pajama, or deep blue kurta with dark trousers."
    },
    short: {
      goal: "support a taller visual flow",
      best: "monochrome, vertical colour flow and low-contrast top-bottom combinations",
      avoid: "strong contrast that visually cuts height",
      outfit: "All navy outfit",
      traditional: "Single-colour kurta sets or kurta with similar-tone trousers work best."
    }
  },
  women: {
    pear: {
      goal: "balance upper and lower proportions",
      best: "bright or light top colours with darker bottoms",
      avoid: "very bright lower pieces with a muted top",
      outfit: "White top + black skirt",
      traditional: "Bright blouse, embellished dupatta or heavier upper colour with a darker skirt."
    },
    apple: {
      goal: "guide attention away from the waist and toward face/outer layers",
      best: "dark centre colours with brighter jackets, dupattas or pallu details",
      avoid: "large bright blocks around the waist",
      outfit: "Dark dress + light jacket",
      traditional: "Darker saree centre with lighter pallu, or dark kurti with light dupatta."
    },
    hourglass: {
      goal: "highlight natural balance",
      best: "monochrome, solid colours and well-fitted colour placement",
      avoid: "random high contrast that breaks the body line",
      outfit: "Solid red dress",
      traditional: "Same-colour saree or fitted anarkali in one rich festive shade."
    },
    rectangle: {
      goal: "create curves and dimension",
      best: "colour blocking, light-dark contrast and waist emphasis",
      avoid: "flat, boxy one-colour styling without shape",
      outfit: "Light top + dark waist belt + light bottom",
      traditional: "Contrasting blouse, waist detail and lighter dupatta can create shape."
    }
  }
};

const outfits = {
  traditional: {
    warm: [
      ["Kurta or saree set", "Choose marigold, rust, olive or teal with antique gold jewellery."],
      ["Festive layering", "Add a textured dupatta or stole in cream, copper or bottle green."],
      ["Footwear", "Tan, bronze or muted gold keeps the palette warm and intentional."]
    ],
    cool: [
      ["Saree or sherwani", "Try sapphire, wine, berry, silver or icy pastel accents."],
      ["Festive layering", "Use pearl, silver or navy details instead of yellow-heavy gold."],
      ["Footwear", "Charcoal, black, silver or deep blue will sharpen the look."]
    ],
    neutral: [
      ["Kurta, lehenga or saree", "Moss, rose, indigo, camel and wine tones will sit naturally."],
      ["Festive layering", "Mix matte metal jewellery with either soft gold or silver."],
      ["Footwear", "Cocoa, tan, pewter or black are all safe depending on contrast."]
    ]
  },
  formal: {
    warm: [
      ["Office core", "Camel, olive, ivory and deep teal make a polished base."],
      ["Suiting", "Brown, warm charcoal or forest green reads softer than stark black."],
      ["Accent", "Use copper, terracotta or mustard in ties, scarves or pocket squares."]
    ],
    cool: [
      ["Office core", "Navy, charcoal, pearl white and slate blue are strongest."],
      ["Suiting", "Black, graphite or deep blue will frame the face cleanly."],
      ["Accent", "Ruby, plum or cobalt adds colour without looking loud."]
    ],
    neutral: [
      ["Office core", "Stone, navy, taupe, white and soft black work reliably."],
      ["Suiting", "Charcoal, espresso or indigo keeps contrast controlled."],
      ["Accent", "Dusty rose, moss or merlot adds personality while staying formal."]
    ]
  },
  party: {
    warm: [
      ["Statement fit", "Bronze, emerald, rust or marigold will bring energy to evening light."],
      ["Texture", "Try satin, raw silk, velvet or structured linen with warm metal details."],
      ["Balance", "Keep one piece neutral if the main colour is very saturated."]
    ],
    cool: [
      ["Statement fit", "Aubergine, sapphire, fuchsia, silver or black delivers drama."],
      ["Texture", "Velvet, satin and crisp shirting suit cooler contrast beautifully."],
      ["Balance", "Use silver, pearl or gunmetal accessories for a cleaner finish."]
    ],
    neutral: [
      ["Statement fit", "Wine, jade, ink, rose or camel lets you choose soft or bold."],
      ["Texture", "Suede, satin, denim, silk blends and matte leather all work."],
      ["Balance", "Pair deep colour with one quiet neutral to keep it expensive-looking."]
    ]
  },
  casual: {
    warm: [
      ["Daily base", "Cream, olive, tan, denim and rust are easy repeat colours."],
      ["Top picks", "Try peach, sage, ivory or terracotta near the face."],
      ["Finish", "Brown leather, woven textures and warm sneakers complete the look."]
    ],
    cool: [
      ["Daily base", "White, grey, navy, black and washed blue are easy anchors."],
      ["Top picks", "Rose, lavender, cobalt or berry will brighten the face."],
      ["Finish", "Silver hardware, black leather and clean white sneakers work well."]
    ],
    neutral: [
      ["Daily base", "Oat, denim, moss, white, charcoal and cocoa are versatile."],
      ["Top picks", "Dusty rose, muted teal, taupe or indigo keep things balanced."],
      ["Finish", "Mix warm and cool accessories, but keep them simple."]
    ]
  }
};

function setPreviewVisible(isVisible) {
  emptyState.hidden = isVisible;
  preview.hidden = !isVisible;
}

function canUseFaceScan() {
  return Boolean(selectedGender && selectedBodyType);
}

function showPage(page) {
  currentPage = page;
  profilePage.hidden = page !== "profile";
  scanPage.hidden = page !== "scan";
  resultsPage.hidden = page !== "results";

  if (page !== "scan") {
    stopCamera();
  }

  updateFlowStatus();
}

function updateCaptureGate() {
  const isUnlocked = canUseFaceScan();
  capturePanel.classList.toggle("locked", !isUnlocked);
  cameraButton.disabled = !isUnlocked;
  snapButton.disabled = !isUnlocked || !stream;

  if (!isUnlocked) {
    stopCamera();
    emptyState.hidden = false;
    preview.hidden = true;
    faceBox.hidden = true;
    emptyTitle.textContent = "Complete style profile";
    emptyCopy.textContent = "Choose gender and body type first. Face analysis unlocks after Step 2.";
    modelStatus.textContent = "Complete Step 2 to unlock scan";
    return;
  }

  if (!currentAnalysis && !stream) {
    emptyState.hidden = false;
    preview.hidden = true;
    emptyTitle.textContent = "Ready for face analysis";
    emptyCopy.textContent = "Now upload a clear portrait or activate camera input.";
    modelStatus.textContent = "Face analysis unlocked";
  }
}

function canStartFaceAction() {
  if (!canUseFaceScan()) {
    updateCaptureGate();
    return false;
  }

  return true;
}

function imageToCanvas(source) {
  const maxWidth = source === camera ? 1200 : 1400;
  const naturalWidth = source.videoWidth || source.naturalWidth;
  const naturalHeight = source.videoHeight || source.naturalHeight;
  const ratio = source === camera ? 3 / 4 : naturalHeight / naturalWidth;
  const width = Math.min(maxWidth, naturalWidth);
  const height = Math.round(width * ratio);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (source === camera) {
    const sourceRatio = naturalWidth / naturalHeight;
    const targetRatio = width / height;
    let sx = 0;
    let sy = 0;
    let sw = naturalWidth;
    let sh = naturalHeight;

    if (sourceRatio > targetRatio) {
      sw = naturalHeight * targetRatio;
      sx = (naturalWidth - sw) / 2;
    } else {
      sh = naturalWidth / targetRatio;
      sy = (naturalHeight - sh) / 2;
    }

    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, width, height);
    ctx.restore();
  } else {
    ctx.drawImage(source, 0, 0, width, height);
  }
  return ctx;
}

async function detectFace(source) {
  const width = source.videoWidth || source.naturalWidth;
  const height = source.videoHeight || source.naturalHeight;

  if ("FaceDetector" in window) {
    try {
      const detector = new FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      const faces = await detector.detect(source);
      if (faces.length) {
        const box = faces[0].boundingBox;
        return {
          x: box.x / width,
          y: box.y / height,
          width: box.width / width,
          height: box.height / height,
          source: "Face detected",
          detected: true
        };
      }
      return null;
    } catch (error) {
      console.warn("Native face detection unavailable", error);
    }
  }

  return {
    x: 0.29,
    y: 0.16,
    width: 0.42,
    height: 0.56,
    source: "Face area estimated",
    detected: false
  };
}

function validateFaceQuality(face, samples) {
  if (!face) {
    return "Face not clearly detected. Please upload or capture again with your face visible from hairline to chin.";
  }

  if (face.detected) {
    const marginX = Math.min(face.x, 1 - (face.x + face.width));
    const marginY = Math.min(face.y, 1 - (face.y + face.height));
    const faceArea = face.width * face.height;

    if (faceArea < 0.045) {
      return "Your face is too far from the camera. Move closer and try again.";
    }

    if (marginX < -0.01 || marginY < -0.01 || face.y + face.height > 1.02) {
      return "Your face looks cropped. Please keep hairline, jaw and chin clearly inside the frame.";
    }
  }

  if (samples.length < 4) {
    return "Lighting or visibility is not clear enough. Please try again in brighter, even light.";
  }

  return "";
}

function clearAnalysisResults(statusText = "Analysing face") {
  currentAnalysis = null;
  currentFaceImageDataUrl = "";
  selectedPaletteIndex = null;
  selectedClothType = "";
  faceBox.hidden = true;
  toneStrip.innerHTML = "";
  depthValue.textContent = "Waiting";
  undertoneValue.textContent = "Waiting";
  contrastValue.textContent = "Waiting";
  paletteGrid.innerHTML = "";
  paletteLabel.textContent = "Personal palette";
  occasionLabel.textContent = "Choose palette first";
  internetLabel.textContent = "Choose clothing type";
  lookTitle.textContent = statusText;
  lookCopy.textContent = "Checking face visibility before creating colour combinations.";
  modelStatus.textContent = statusText;
  renderClothTypes(null);
  renderInternetExamples(null);
  renderGlassesRecommendations();
}

function resetFaceCapture(message) {
  clearAnalysisResults("Face not clear");
  showPage("scan");
  preview.src = "";
  preview.hidden = true;
  emptyState.hidden = false;
  lookTitle.textContent = "Try face scan again";
  lookCopy.textContent = message;
  modelStatus.textContent = "Face not clear";
  emptyTitle.textContent = "Face not clearly visible";
  emptyCopy.textContent = "Please try again with your full face visible from hairline to chin.";
}

function getFrameColors() {
  if (!currentAnalysis) return ["black", "brown", "silver"];
  if (currentAnalysis.depth === "Light") return ["black", "blue", "burgundy"];
  if (currentAnalysis.depth === "Medium") return ["brown", "gold", "olive"];
  return ["gold", "silver", "bright colour"];
}

function getGenderFrameNote(shape) {
  const men = {
    round: "For men, sharp black or metal frames make the face look more defined.",
    square: "For men, aviators or curved frames balance a strong jawline.",
    oval: "For men, wayfarer or rectangle frames look polished and versatile.",
    heart: "For men, thin metal or rimless frames keep the forehead area light.",
    diamond: "For men, oval or rimless frames highlight cheekbones without narrowing the face."
  };
  const women = {
    round: "For women, cat-eye or angular frames add lift and definition.",
    square: "For women, oversized round frames soften strong angles beautifully.",
    oval: "For women, bold fashion frames work well because the face is naturally balanced.",
    heart: "For women, light elegant frames or rimless styles balance the top of the face.",
    diamond: "For women, oval and cat-eye frames highlight cheekbones well."
  };

  return (selectedGender === "women" ? women : men)[shape];
}

function renderGlassesRecommendations() {
  glassesGrid.innerHTML = "";

  if (!selectedFaceShape) {
    glassesLabel.textContent = "Choose face shape";
    const card = document.createElement("article");
    card.className = "internet-card placeholder-card";
    card.innerHTML = `
      <strong>Accessory profile waiting</strong>
      <span>Select your face shape to get glasses and sunglasses suggestions based on facial structure, skin tone and occasion.</span>
    `;
    glassesGrid.append(card);
    return;
  }

  const rule = faceShapeRules[selectedFaceShape];
  const frameColors = getFrameColors();
  glassesLabel.textContent = capitalize(selectedFaceShape);

  rule.best.forEach((frame, index) => {
    const frameColor = frameColors[index % frameColors.length];
    const occasionWord = currentOccasion === "traditional" ? "wedding ethnic outfit" : `${currentOccasion} outfit`;
    const search = encodeURIComponent(`${selectedGender} ${frameColor} ${frame} glasses sunglasses ${selectedFaceShape} face ${occasionWord}`);
    const card = document.createElement("article");
    card.className = "internet-card accessory-card";
    card.innerHTML = `
      <div>
        <strong>${frameColor} ${frame} frames</strong>
        <span>Face shape: ${capitalize(selectedFaceShape)} / Goal: ${rule.goal}</span>
        <p class="outfit-formula">${frameColor} ${frame} glasses contrast your ${selectedFaceShape} face shape instead of copying it.</p>
        <p class="fit-guidance">${rule.effect}. Avoid ${rule.avoid}.</p>
        <p class="fit-guidance">${getGenderFrameNote(selectedFaceShape)}</p>
        <p class="fit-guidance">Frame colour works with your detected ${currentAnalysis?.depth?.toLowerCase() || "personal"} skin depth: ${frameColors.join(", ")}.</p>
        <a href="https://www.google.com/search?tbm=isch&q=${search}" target="_blank" rel="noreferrer">Search ${frameColor} ${frame} frames</a>
      </div>
    `;
    glassesGrid.append(card);
  });
}

function sampleSkin(ctx, face) {
  const { width, height } = canvas;
  const region = {
    x: Math.floor(face.x * width),
    y: Math.floor(face.y * height),
    width: Math.floor(face.width * width),
    height: Math.floor(face.height * height)
  };

  const points = [
    [0.5, 0.38],
    [0.35, 0.48],
    [0.65, 0.48],
    [0.42, 0.62],
    [0.58, 0.62],
    [0.5, 0.72],
    [0.32, 0.34],
    [0.68, 0.34]
  ];

  const samples = points.map(([px, py]) => {
    const sx = Math.max(0, Math.min(width - 1, Math.floor(region.x + region.width * px)));
    const sy = Math.max(0, Math.min(height - 1, Math.floor(region.y + region.height * py)));
    const sampleSize = Math.max(8, Math.floor(region.width * 0.055));
    return averagePatch(ctx, sx, sy, sampleSize);
  });

  return samples.filter(Boolean);
}

function averagePatch(ctx, cx, cy, size) {
  const half = Math.floor(size / 2);
  const x = Math.max(0, cx - half);
  const y = Math.max(0, cy - half);
  const w = Math.min(size, canvas.width - x);
  const h = Math.min(size, canvas.height - y);
  const pixels = ctx.getImageData(x, y, w, h).data;
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const pr = pixels[i];
    const pg = pixels[i + 1];
    const pb = pixels[i + 2];
    const brightness = (pr + pg + pb) / 3;
    const saturation = Math.max(pr, pg, pb) - Math.min(pr, pg, pb);

    if (brightness > 42 && brightness < 242 && saturation < 105) {
      r += pr;
      g += pg;
      b += pb;
      count += 1;
    }
  }

  if (!count) return null;
  return {
    r: Math.round(r / count),
    g: Math.round(g / count),
    b: Math.round(b / count)
  };
}

function classify(samples) {
  const avg = samples.reduce(
    (acc, color) => ({
      r: acc.r + color.r / samples.length,
      g: acc.g + color.g / samples.length,
      b: acc.b + color.b / samples.length
    }),
    { r: 0, g: 0, b: 0 }
  );

  const luminance = 0.2126 * avg.r + 0.7152 * avg.g + 0.0722 * avg.b;
  const warmth = avg.r - avg.b;
  const olive = avg.g - (avg.r + avg.b) / 2;
  const depth = luminance > 177 ? "Light" : luminance > 116 ? "Medium" : "Deep";
  const undertone = warmth > 18 || olive > 8 ? "warm" : warmth < -4 ? "cool" : "neutral";
  const contrastScore = Math.max(avg.r, avg.g, avg.b) - Math.min(avg.r, avg.g, avg.b);
  const contrast = contrastScore > 58 ? "High" : contrastScore > 34 ? "Medium" : "Soft";

  return {
    average: avg,
    depth,
    undertone,
    contrast,
    luminance: Math.round(luminance),
    samples
  };
}

function renderFaceBox(face) {
  faceBox.hidden = false;
  faceBox.style.left = `${face.x * 100}%`;
  faceBox.style.top = `${face.y * 100}%`;
  faceBox.style.width = `${face.width * 100}%`;
  faceBox.style.height = `${face.height * 100}%`;
}

function renderToneStrip(samples) {
  toneStrip.innerHTML = "";
  samples.forEach((color) => {
    const chip = document.createElement("span");
    chip.className = "tone-chip";
    chip.style.background = rgb(color);
    toneStrip.append(chip);
  });
}

function renderRecommendations() {
  if (!currentAnalysis) return;
  const undertone = currentAnalysis.undertone;
  const depth = currentAnalysis.depth;
  const selectedPalettes = buildBodyAwarePalettes(undertone, depth);
  const activePalette = selectedPaletteIndex === null ? null : selectedPalettes[selectedPaletteIndex];

  depthValue.textContent = depth;
  undertoneValue.textContent = capitalize(undertone);
  contrastValue.textContent = currentAnalysis.contrast;
  paletteLabel.textContent = selectedPaletteIndex === null ? "Choose one palette" : activePalette[0];
  occasionLabel.textContent = selectedPaletteIndex === null ? "Choose palette first" : capitalize(currentOccasion);
  lookTitle.textContent = `${capitalize(currentOccasion)} look for ${depth.toLowerCase()} ${undertone} tone`;
  lookCopy.textContent = buildLookCopy(currentAnalysis, currentOccasion, activePalette);

  paletteGrid.innerHTML = "";
  selectedPalettes.forEach((palette, index) => {
    const [name, description, colors] = palette;
    const card = document.createElement("button");
    card.type = "button";
    card.className = `palette-card${index === selectedPaletteIndex ? " selected" : ""}`;
    card.dataset.paletteIndex = index;
    card.innerHTML = `
      <div class="swatches">${colors.map((color) => `<span style="background:${color}"></span>`).join("")}</div>
      <strong>${name}</strong>
      <span>${buildPaletteExplanation(name, description, colors)}</span>
    `;
    paletteGrid.append(card);
  });

  renderClothTypes(activePalette);
  renderInternetExamples(activePalette);
  renderGlassesRecommendations();
  updateFlowStatus();
}

function buildPaletteExplanation(name, description, colors) {
  const colorNames = colors.map(hexToColorName);
  const strategy = getBodyStrategy();
  const bodyReason = strategy
    ? ` It supports your body profile because ${strategy.best} helps ${strategy.goal}.`
    : "";
  return `${description}. This combines ${colorNames.join(", ")} so the outfit has a clear main shade, support shade and accent.${bodyReason}`;
}

function buildBodyAwarePalettes(undertone, depth) {
  const skinPalettes = palettes[undertone][depth];
  const strategy = getBodyStrategy();

  if (!strategy) return skinPalettes;

  const base = skinPalettes.map(([name, description, colors]) => [
    name,
    `${description} / ${strategy.best}`,
    colors
  ]);

  if (selectedGender === "men") {
    const menPalettes = {
      slim: [
        ["Light Volume", "Light + light combination to add presence", ["#cfe8ff", "#e7d3ad", "#f7f2e7"]],
        ["Pastel Balance", "Soft pastel top with calm neutral base", ["#bfe8da", "#f3b59f", "#d8c7a3"]]
      ],
      athletic: [
        ["Medium Monochrome", "Balanced medium tones with clean structure", ["#1d3557", "#314f3f", "#2f343b"]],
        ["Navy Control", "Navy and dark denim keep proportions sharp", ["#16294a", "#1f2f46", "#0e1117"]]
      ],
      broad: [
        ["Dark Vertical", "Dark low-contrast pairing for a clean line", ["#050505", "#151a22", "#243047"]],
        ["Charcoal Flow", "Same-depth colours reduce visual breaks", ["#23262b", "#111827", "#2f3640"]]
      ],
      short: [
        ["All Navy", "Monochrome vertical flow to support height", ["#0b1f3a", "#12345a", "#081522"]],
        ["Single Line", "Same-colour top and bottom with subtle texture", ["#20242b", "#2f3540", "#14171d"]]
      ]
    };
    return [...menPalettes[selectedBodyType], ...base].slice(0, 5);
  }

  const womenPalettes = {
    pear: [
      ["Bright Top Dark Base", "Light upper colour with darker bottom for balance", ["#fff7ee", "#e8436f", "#141820"]],
      ["Blouse Focus", "Brighter blouse/dupatta shade with grounded lower colour", ["#f5d35c", "#1f4538", "#111111"]]
    ],
    apple: [
      ["Dark Centre Light Layer", "Darker core with brighter outer layer", ["#17151c", "#f1d6a8", "#8b1e3f"]],
      ["Pallu Lift", "Light pallu or jacket shade pulls attention upward", ["#251f2d", "#d8e7ee", "#3e6580"]]
    ],
    hourglass: [
      ["Solid Statement", "One strong colour highlights natural balance", ["#b1123f", "#8f0f33", "#5f0b24"]],
      ["Monochrome Luxe", "Same-colour styling with shade variation", ["#0f4c5c", "#146c73", "#08343d"]]
    ],
    rectangle: [
      ["Structured Blocking", "Light-dark contrast creates dimension", ["#f7efe5", "#111827", "#f7efe5"]],
      ["Waist Contrast", "Contrast at waist creates shape", ["#cfe8ff", "#191919", "#f1c6d3"]]
    ]
  };

  return [...womenPalettes[selectedBodyType], ...base].slice(0, 5);
}

function getBodyStrategy() {
  if (!selectedGender || !selectedBodyType) return null;
  return bodyColorStrategies[selectedGender]?.[selectedBodyType] || null;
}

function buildLookCopy(analysis, occasion, activePalette) {
  const depthPhrase = {
    Light: "keep colour close to the face fresh and clear",
    Medium: "use richer mid-tones with one clean contrast colour",
    Deep: "lean into saturated colour, jewel tones and defined neutrals"
  }[analysis.depth];
  const undertonePhrase = {
    warm: "golden, earthy and green-based shades will usually feel harmonious",
    cool: "blue-based, rose and jewel shades will usually look sharper",
    neutral: "balanced warm-cool mixes give you the most flexibility"
  }[analysis.undertone];
  const strategy = getBodyStrategy();
  const bodyPhrase = strategy
    ? ` For your body profile, the goal is to ${strategy.goal}; recommended colour placement is ${strategy.best}.`
    : " Select gender and body type to make the clothing suggestions more specific.";
  const palettePhrase = activePalette
    ? ` You selected ${activePalette[0]}; the next step explains exact clothing pieces, fit, fabric and styling using those colours.`
    : " Choose one colour combination to unlock clothing categories.";

  return `For ${occasion}, ${depthPhrase}. Since the read is ${analysis.undertone}, ${undertonePhrase}.${bodyPhrase}${palettePhrase}`;
}

async function analyseSource(source) {
  clearAnalysisResults("Analysing face");
  const ctx = imageToCanvas(source);
  const face = await detectFace(source);
  if (!face) {
    resetFaceCapture("Face not clearly detected. Please upload or capture again with your face visible from hairline to chin.");
    return;
  }
  const samples = sampleSkin(ctx, face);
  const qualityIssue = validateFaceQuality(face, samples);

  if (qualityIssue) {
    resetFaceCapture(qualityIssue);
    return;
  }

  if (!samples.length) {
    resetFaceCapture("Lighting or visibility is not clear enough. Please try again in brighter, even light.");
    return;
  }

  currentAnalysis = classify(samples);
  currentFaceImageDataUrl = canvas.toDataURL("image/png");
  renderFaceBox(face);
  renderToneStrip(samples);
  renderRecommendations();
  modelStatus.textContent = `${face.source} locally`;
  showPage("results");
}

function rgb(color) {
  return `rgb(${color.r}, ${color.g}, ${color.b})`;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function renderBodyChoices() {
  bodyChoices.innerHTML = "";
  if (!selectedGender) {
    bodyStep.classList.add("locked");
    return;
  }

  bodyStep.classList.remove("locked");
  bodyTypes[selectedGender].forEach(([value, label, copy]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `choice-card${value === selectedBodyType ? " selected" : ""}`;
    button.dataset.bodyType = value;
    button.innerHTML = `<strong>${label}</strong><span>${copy}</span>`;
    bodyChoices.append(button);
  });
}

function renderClothTypes(activePalette) {
  outfitList.innerHTML = "";

  if (!activePalette || !selectedGender || !selectedBodyType) {
    const card = document.createElement("article");
    card.className = "outfit-card muted-card";
    card.innerHTML = `
      <h3>Locked</h3>
      <p>Select gender, body type and one palette to unlock clothing categories for ${currentOccasion}.</p>
    `;
    outfitList.append(card);
    return;
  }

  const strategy = getBodyStrategy();
  clothTypes[selectedGender][currentOccasion].forEach((clothType, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `outfit-card cloth-card${clothType === selectedClothType ? " selected" : ""}`;
    card.dataset.clothType = clothType;
    const colors = activePalette[2];
    card.innerHTML = `
      <div class="fabric-row">${colors.map((color) => `<span class="fabric-dot" style="background:${color}"></span>`).join("")}</div>
      <h3>${clothType}</h3>
      <p>${index === 0 && strategy ? buildBodyClothTip(strategy) : buildClothTip(clothType)}</p>
    `;
    outfitList.append(card);
  });
}

function buildBodyClothTip(strategy) {
  const eventTip = currentOccasion === "traditional" ? strategy.traditional : strategy.outfit;
  return `${eventTip} This enhances balance and proportion through colour placement.`;
}

function buildClothTip(clothType) {
  const tips = {
    kurta: "Choose a length and shoulder fit that feels clean, then let the palette carry the mood.",
    lehenga: "Balance heavy embroidery with one calmer shade from the chosen palette.",
    saree: "Use the blouse or border as the contrast point for a sharper finish.",
    anarkali: "A defined waist and flowing lower shape works well for movement.",
    suit: "Keep the main suit neutral and place the palette colour in shirt, tie or pocket detail.",
    blazer: "A structured blazer makes the palette look more intentional.",
    "dress shirt": "Use crisp fabric and one strong accent shade near the face.",
    trousers: "Darker trousers ground the outfit and let upper colour read cleaner.",
    "one piece": "Let one colour dominate, then use accessories for the supporting shade.",
    "co-ord set": "Matching sets look stronger when one piece has texture or print.",
    "crop top": "Pair with a higher waist or outer layer for proportion control.",
    "maxi dress": "Long vertical flow works best with a clear contrast accessory.",
    "t-shirt": "Use the tee as the face-brightening colour and keep bottoms grounded.",
    jeans: "Mid or dark wash denim works with almost every generated palette.",
    top: "Choose neckline and sleeve shape based on comfort, then use colour for impact.",
    skirt: "Balance volume with a fitted or structured top.",
    sherwani: "Jewel tones, metallic texture and clean trousers create a premium traditional look.",
    "nehru jacket": "Use the jacket as the statement layer over a calmer base.",
    "pathani suit": "Deep solids and minimal contrast keep it modern.",
    "statement jacket": "Let the jacket take the loudest palette colour.",
    "printed shirt": "Match print colours to the chosen palette so it feels designed.",
    bandhgala: "High collars work best with deep colours and controlled accessories.",
    overshirt: "Wear it open over a clean base to create vertical lines.",
    polo: "A fitted polo in one palette colour is simple and sharp."
  };

  return tips[clothType] || "Use fit first, then colour and fabric texture to finish the look.";
}

function hexToColorName(hex) {
  const exactNames = {
    "#050505": "black",
    "#151a22": "deep navy",
    "#243047": "dark blue",
    "#23262b": "charcoal",
    "#111827": "black navy",
    "#2f3640": "slate grey",
    "#0b1f3a": "navy",
    "#12345a": "dark blue",
    "#081522": "midnight blue",
    "#20242b": "charcoal",
    "#2f3540": "slate grey",
    "#14171d": "black"
  };
  const normalizedHex = hex.toLowerCase();
  if (exactNames[normalizedHex]) return exactNames[normalizedHex];

  const palette = [
    ["black", "#050505"],
    ["charcoal", "#23262b"],
    ["navy", "#0b1f3a"],
    ["dark blue", "#12345a"],
    ["royal blue", "#1f5aa6"],
    ["sky blue", "#cfe8ff"],
    ["teal", "#0f6c64"],
    ["emerald green", "#014d45"],
    ["olive green", "#657a42"],
    ["mint green", "#bfe8da"],
    ["cream", "#f7f2e7"],
    ["ivory", "#fff7ee"],
    ["beige", "#e7d3ad"],
    ["gold", "#f5d35c"],
    ["mustard", "#c5902f"],
    ["peach", "#f3b59f"],
    ["rust", "#923f24"],
    ["maroon", "#8b1e3f"],
    ["red", "#b1123f"],
    ["pink", "#f1c6d3"],
    ["plum", "#5c1f42"],
    ["lavender", "#c9b8e8"],
    ["grey", "#738091"],
    ["white", "#ffffff"]
  ];
  const rgbValue = hexToRgb(hex);
  const nearest = palette.reduce(
    (best, [name, color]) => {
      const current = hexToRgb(color);
      const distance =
        (rgbValue.r - current.r) ** 2 +
        (rgbValue.g - current.g) ** 2 +
        (rgbValue.b - current.b) ** 2;
      return distance < best.distance ? { name, distance } : best;
    },
    { name: "matched colour", distance: Infinity }
  );

  return nearest.name;
}

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16)
  };
}

function buildExactClothingSearch(selectedColorNames) {
  const colorPair = selectedColorNames.join(" and ");
  const quotedPair = `"${colorPair}"`;
  const quotedCloth = `"${selectedClothType}"`;
  const occasionWords = currentOccasion === "traditional" ? "traditional ethnic wear" : `${currentOccasion} outfit`;
  const genderWord = selectedGender === "women" ? "women" : "men";

  return [
    genderWord,
    occasionWords,
    quotedCloth,
    quotedPair,
    "colour combination",
    "outfit"
  ].join(" ");
}

function buildFitGuidance() {
  const guidance = {
    men: {
      slim: "Fit: regular or lightly structured fit. Avoid very tight all-dark styling because it can reduce visual volume.",
      athletic: "Fit: regular fit with clean shoulders. Avoid extra-tight pieces if you want a balanced shape.",
      broad: "Fit: straight or relaxed fit. Keep the top and bottom close in colour to create a cleaner vertical line.",
      short: "Fit: slim-straight fit with minimal breaks. Avoid oversized long layers that cut height."
    },
    women: {
      pear: "Fit: defined upper detail with a darker, cleaner lower half to enhance balance.",
      apple: "Fit: relaxed or A-line through the centre with brighter outer layers near the face.",
      hourglass: "Fit: tailored or softly fitted pieces that follow the natural waistline.",
      rectangle: "Fit: structured pieces, waist detail or colour blocking to create shape."
    }
  };

  return guidance[selectedGender]?.[selectedBodyType] || "Fit: choose a comfortable structured fit that supports balance and proportion.";
}

function buildOutfitStatement(selectedColorNames) {
  const primary = selectedColorNames[0];
  const secondary = selectedColorNames[1] || selectedColorNames[0];
  const formulas = {
    men: {
      "kurta set": `${primary} kurta with ${secondary} shalwar or pajama.`,
      sherwani: `${primary} sherwani with ${secondary} stole or churidar.`,
      "nehru jacket": `${primary} nehru jacket over a ${secondary} kurta.`,
      "pathani suit": `${primary} pathani kurta with ${secondary} salwar.`,
      suit: `${primary} blazer with ${secondary} shirt and ${primary} trousers.`,
      blazer: `${primary} blazer with ${secondary} shirt and dark trousers.`,
      "dress shirt": `${primary} dress shirt with ${secondary} trousers.`,
      trousers: `${primary} trousers with a ${secondary} shirt or jacket.`,
      "statement jacket": `${primary} statement jacket with ${secondary} base layer.`,
      "printed shirt": `${primary} and ${secondary} printed shirt with neutral trousers.`,
      bandhgala: `${primary} bandhgala with ${secondary} trousers.`,
      "co-ord set": `${primary} and ${secondary} co-ord set with low contrast styling.`,
      "t-shirt": `${primary} t-shirt with ${secondary} jeans or trousers.`,
      jeans: `${primary} jeans with a ${secondary} top layer.`,
      overshirt: `${primary} overshirt over a ${secondary} t-shirt.`,
      polo: `${primary} polo with ${secondary} chinos or jeans.`
    },
    women: {
      kurti: `${primary} kurti with ${secondary} pants or palazzo.`,
      lehenga: `${primary} lehenga with ${secondary} blouse or dupatta.`,
      saree: `${primary} saree with ${secondary} blouse or pallu detail.`,
      anarkali: `${primary} anarkali with ${secondary} dupatta.`,
      blazer: `${primary} blazer with ${secondary} top and tailored bottoms.`,
      shirt: `${primary} shirt with ${secondary} trousers or skirt.`,
      trousers: `${primary} trousers with a ${secondary} blouse or blazer.`,
      "midi dress": `${primary} midi dress with ${secondary} jacket or accessories.`,
      "one piece": `${primary} one-piece dress with ${secondary} accessories.`,
      "co-ord set": `${primary} and ${secondary} co-ord set with balanced colour blocking.`,
      "crop top": `${primary} crop top with ${secondary} high-waist bottom.`,
      "maxi dress": `${primary} maxi dress with ${secondary} layer or dupatta.`,
      "t-shirt": `${primary} t-shirt with ${secondary} jeans or skirt.`,
      jeans: `${primary} jeans with a ${secondary} top.`,
      top: `${primary} top with ${secondary} jeans, skirt or trousers.`,
      skirt: `${primary} skirt with a ${secondary} fitted top.`
    }
  };

  return formulas[selectedGender]?.[selectedClothType] || `${primary} ${selectedClothType} with ${secondary} supporting pieces.`;
}

function buildDetailedStyleGuide(selectedColorNames) {
  const outfitStatement = buildOutfitStatement(selectedColorNames);
  const fitGuidance = buildFitGuidance();
  const primary = selectedColorNames[0];
  const secondary = selectedColorNames[1] || selectedColorNames[0];
  const accent = selectedColorNames[2] || secondary;
  const traditional = currentOccasion === "traditional";
  const fabricByOccasion = {
    traditional: selectedGender === "men"
      ? "cotton silk, raw silk, linen blend or jacquard for a richer ethnic finish"
      : "silk blend, georgette, chanderi, cotton silk or organza depending on comfort",
    formal: "structured cotton, wool blend, crepe, suiting fabric or crisp poplin",
    party: "satin, velvet, textured knit, silk blend or a polished statement fabric",
    casual: "cotton, denim, jersey, linen or soft twill for easy daily wear"
  };
  const accessoryByOccasion = {
    traditional: selectedGender === "men"
      ? `Use ${accent} in a stole, pocket square, mojaris or minimal metal detail.`
      : `Use ${accent} in earrings, bangles, dupatta border, clutch or sandals.`,
    formal: `Keep accessories minimal; use ${accent} only as a watch strap, belt, tie, scarf or small bag detail.`,
    party: `Use ${accent} as the statement detail through shoes, clutch, jewellery or one shiny layer.`,
    casual: `Keep ${accent} subtle through sneakers, belt, bag or an overshirt detail.`
  };
  const reason = getBodyStrategy()
    ? `This works because ${getBodyStrategy().best} helps ${getBodyStrategy().goal}, while the face scan keeps the colours in a flattering undertone family.`
    : "This works because the palette keeps the outfit coordinated while still giving one clear main colour and one supporting shade.";

  return {
    formula: outfitStatement,
    placement: traditional
      ? `Use ${primary} as the main garment colour, ${secondary} for the lower piece or blouse, and ${accent} as the festive accent.`
      : `Use ${primary} as the main visible piece, ${secondary} as the supporting base, and ${accent} only as a controlled accent.`,
    fit: fitGuidance,
    fabric: `Fabric: ${fabricByOccasion[currentOccasion]}.`,
    accessories: accessoryByOccasion[currentOccasion],
    reason
  };
}

function renderInternetExamples(activePalette) {
  internetGrid.innerHTML = "";
  activeOutfitVariants = [];

  if (!activePalette || !selectedClothType || !selectedGender || !selectedBodyType) {
    internetLabel.textContent = "Choose clothing type";
    const card = document.createElement("article");
    card.className = "internet-card placeholder-card";
    card.innerHTML = `
      <strong>Waiting for final choice</strong>
      <span>After you pick a clothing type, this panel explains the exact outfit, colour placement, fit, fabric and accessories.</span>
    `;
    internetGrid.append(card);
    return;
  }

  const paletteName = activePalette[0];
  const colors = activePalette[2];
  const colorNames = colors.map(hexToColorName);
  const strategy = getBodyStrategy();
  internetLabel.textContent = selectedClothType;

  [
    [0, 1],
    [0, 2],
    [1, 2]
  ].forEach((pair, index) => {
    const item = index + 1;
    const selectedColorNames = pair.map((colorIndex) => colorNames[colorIndex]);
    const selectedHexes = pair.map((colorIndex) => colors[colorIndex]);
    const guide = buildDetailedStyleGuide(selectedColorNames);
    activeOutfitVariants.push({
      colors: selectedColorNames,
      hexes: selectedHexes,
      outfitStatement: guide.formula,
      fitGuidance: guide.fit
    });
    const card = document.createElement("article");
    card.className = "internet-card";
    card.innerHTML = `
      <div>
        <strong>${capitalize(selectedClothType)} guide ${item}</strong>
        <div class="exact-color-row">
          ${selectedHexes.map((color, colorIndex) => `<span class="fabric-dot" style="background:${color}" title="${selectedColorNames[colorIndex]}"></span>`).join("")}
        </div>
        <span>${paletteName}: ${selectedColorNames.join(" + ")}</span>
        <p class="outfit-formula">${guide.formula}</p>
        <p class="fit-guidance">${guide.placement}</p>
        <p class="fit-guidance">${guide.fit}</p>
        <p class="fit-guidance">${guide.fabric}</p>
        <p class="fit-guidance">${guide.accessories}</p>
        <p class="fit-guidance">${guide.reason}</p>
      </div>
    `;
    internetGrid.append(card);
  });
}

function updateFlowStatus() {
  if (!selectedGender) {
    flowStatus.textContent = "Step 1";
  } else if (!selectedBodyType) {
    flowStatus.textContent = "Step 2";
  } else if (!currentAnalysis) {
    flowStatus.textContent = "Scan face";
  } else if (selectedPaletteIndex === null) {
    flowStatus.textContent = "Step 3";
  } else if (!selectedClothType) {
    flowStatus.textContent = "Step 4";
  } else {
    flowStatus.textContent = "Step 5";
  }
}

photoInput.addEventListener("change", () => {
  if (!canUseFaceScan()) {
    updateCaptureGate();
    photoInput.value = "";
    return;
  }
  const file = photoInput.files?.[0];
  if (!file) return;
  stopCamera();
  const url = URL.createObjectURL(file);
  preview.onload = async () => {
    URL.revokeObjectURL(url);
    setPreviewVisible(true);
    await analyseSource(preview);
  };
  preview.src = url;
});

uploadTrigger.addEventListener("click", (event) => {
  if (!canStartFaceAction()) {
    event.preventDefault();
  }
});

cameraButton.addEventListener("click", async () => {
  if (!canStartFaceAction()) {
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 960 },
        aspectRatio: { ideal: 1.333333 },
        frameRate: { ideal: 30 }
      }
    });
    camera.srcObject = stream;
    camera.hidden = false;
    preview.hidden = true;
    emptyState.hidden = true;
    snapButton.disabled = false;
    faceBox.hidden = true;
    modelStatus.textContent = "Camera ready";
  } catch (error) {
    modelStatus.textContent = "Camera blocked";
    console.warn(error);
  }
});

snapButton.addEventListener("click", async () => {
  if (!stream) return;
  imageToCanvas(camera);
  preview.src = canvas.toDataURL("image/jpeg", 0.92);
  preview.onload = async () => {
    stopCamera();
    camera.hidden = true;
    setPreviewVisible(true);
    await analyseSource(preview);
  };
});

segments.forEach((segment) => {
  segment.addEventListener("click", () => {
    segments.forEach((item) => item.classList.toggle("active", item === segment));
    currentOccasion = segment.dataset.occasion;
    selectedClothType = "";
    renderRecommendations();
  });
});

genderChoices.addEventListener("click", (event) => {
  const button = event.target.closest("[data-gender]");
  if (!button) return;
  selectedGender = button.dataset.gender;
  selectedBodyType = "";
  clearAnalysisResults("Choose body type");
  [...genderChoices.querySelectorAll(".choice-card")].forEach((item) => {
    item.classList.toggle("selected", item === button);
  });
  renderBodyChoices();
  updateCaptureGate();
  updateFlowStatus();
});

bodyChoices.addEventListener("click", (event) => {
  const button = event.target.closest("[data-body-type]");
  if (!button) return;
  selectedBodyType = button.dataset.bodyType;
  clearAnalysisResults("Ready for face scan");
  selectedClothType = "";
  [...bodyChoices.querySelectorAll(".choice-card")].forEach((item) => {
    item.classList.toggle("selected", item === button);
  });
  updateCaptureGate();
  showPage("scan");
  updateFlowStatus();
});

backToProfile.addEventListener("click", () => {
  showPage("profile");
});

paletteGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-palette-index]");
  if (!button) return;
  selectedPaletteIndex = Number(button.dataset.paletteIndex);
  selectedClothType = "";
  renderRecommendations();
});

outfitList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cloth-type]");
  if (!button) return;
  selectedClothType = button.dataset.clothType;
  renderRecommendations();
});

faceShapeChoices.addEventListener("click", (event) => {
  const button = event.target.closest("[data-face-shape]");
  if (!button) return;
  selectedFaceShape = button.dataset.faceShape;
  [...faceShapeChoices.querySelectorAll(".choice-card")].forEach((item) => {
    item.classList.toggle("selected", item === button);
  });
  renderGlassesRecommendations();
});

function stopCamera() {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
  stream = null;
  camera.hidden = true;
  snapButton.disabled = true;
}

preview.hidden = true;
preview.src = "";
renderBodyChoices();
renderClothTypes(null);
renderInternetExamples(null);
renderGlassesRecommendations();
updateCaptureGate();
showPage("profile");
updateFlowStatus();
