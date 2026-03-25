import confetti from 'canvas-confetti';

// --- GAME STATE & CONFIG --- //
const BASE_MAX_LEVEL = 10;
const REBIRTH_CHROMA_REQ = 1_000_000;
const SAVE_KEY = 'idleColorsSave';

const rebirthUpgradesConfig = {
    maxRed: { name: "Max Red", description: "All colors automatically get +1 level when discovered (Except for Red, Green and Blue).", cost: 1 },
    maxGreen: { name: "Max Green", description: "Colors are added to the mixer at level 8 instead of 10. Also provides x1.5 Chroma.", cost: 1.5 },
    maxBlue: { name: "Max Blue", description: "Colors max level is now 12 instead of 10.", cost: 3 },
    maxYellow: { name: "Max Yellow", description: "X2 Chroma per second, x1.5 rebirth points.", cost: 5, requires: ['maxRed', 'maxGreen'] },
    maxCyan: { name: "Max Cyan", description: "5% chance for a new discovered color to become shiny (x0.7 upgrade cost, x1.5 production).", cost: 8, requires: ['maxGreen', 'maxBlue'] },
    maxPurple: { name: "Max Purple", description: "Unlock a 'random color' button, you can press it every 150 seconds to get a random color.", cost: 15, requires: ['maxRed', 'maxBlue'] },
    maxWhite: { name: "Max White", description: "Now you can merge 3 colors in color mixer instead of 2.", cost: 20, requires: ['maxGreen', 'maxRed', 'maxPurple'] },
    maxBrightRed: { name: "Max Bright Red", description: "Decrease random color cooldown by 10 seconds, x1.25 Chroma and automatically max 'Red' after rebirth.", cost: 40, requires: ['maxWhite'] },
    maxBrightGreen: { name: "Max Bright Green", description: "All colors automatically get +1 level when discovered and automatically maxes 'Green' after rebirth.", cost: 60, requires: ['maxWhite'] },
    maxBrightBlue: { name: "Max Bright Blue", description: "x1.2 Rebirth Points, you start gaining Rebirth Points from 900k Chroma and automatically max 'Blue' after rebirth.", cost: 80, requires: ['maxWhite'] },
    maxBlack: { name: "Max Black", description: "Unlock Rainbow, x3 Rebirth points.", cost: 100, requires: ['maxWhite'] },
    // New Pink Tier Upgrades
    maxBrown: { name: 'Max Brown', description: 'All colors automatically get +2 levels when discovered, red green and blue start with level 8 after rebirth. (Stacks with Max Red)', cost: 1000, requires: ['maxYellow', 'maxBlack'], pinkTier: true },
    maxGrey: { name: 'Max Grey', description: 'Increase colors max level by 2. (e.g. from 12 to 14)', cost: 3000, requires: ['maxWhite', 'maxBlack'], pinkTier: true },
    maxCrimson: { name: 'Max Crimson', description: 'Set random color cooldown to 110 seconds, x3 rebirth points', cost: 5000, requires: ['maxRed', 'maxBlack'], pinkTier: true },
    maxPink: { name: 'Max Pink', description: 'x10 Rebirth Points, unlock \'Transparency\'', cost: 20000, requires: ['maxRed', 'maxWhite'], pinkTier: true }
};

const rainbowUpgradesConfig = {
    brown: { name: 'Brown', description: 'x3 Rebirth Points, start with Black color, red, green and blue start with level 4.', cost: 0.3 },
    grey: { name: 'Grey', description: 'Colors are added to the mixer at level 7, colors max level is now 15. Max Green and Max Blue rebirth upgrades are automatically purchased. Also adds x1.5 Chroma.', cost: 0.7 },
    crimson: { name: 'Crimson', description: 'Start with yellow, purple and cyan after rebirth, all start at 4th level. x1.5 Chroma.', cost: 1.5 },
    pink: { name: 'Pink', description: 'x2 Rebirth Points, unlock more rebirth colors', cost: 2.6 },
    favoriteFlex: { 
        name: 'Favorite Color', 
        description: 'You can now change your favorite color every 50 minutes in settings.', 
        cost: 5 
    }
};

const transparencyUpgradesConfig = {
    'transparentRed': { name: 'Transparent Red', description: 'Permanently auto-purchase max red, green, blue, purple and cyan. Unlock the Player Level system.', cost: 0.7 },
    'transparentGreen': { name: 'Transparent Green', description: 'Permanently auto-purchase \'Crimson\' in Rainbow. Start with White and Black colors. x2.5 Rebirth points and x1.5 Chroma.', cost: 0.3, requires: ['transparentRed'] },
    'transparentBlue': { name: 'Transparent Blue', description: 'Unlock the \'Rainbow\' color, which secretly generates 25% of your total Chroma per second. Its income is not shown in C/s. Also adds x2 Chroma.', cost: 1.5, requires: ['transparentRed'] },
    'transparentWhite': { name: 'Transparent White', description: 'Set random color cooldown to 40s. Colors are added to mixer at level 6. Max color level is increased by 3. Adds a 2.5% chance for a newly discovered color to become shiny.', cost: 2.5, requires: ['transparentRed', 'transparentGreen', 'transparentBlue'] },
};

// Helper function to compare two arrays for equality (order-sensitive)
function arraysAreEqual(arr1, arr2) {
    if (arr1.length !== arr2.length) return false;
    for (let i = 0; i < arr1.length; i++) {
        if (arr1[i] !== arr2[i]) return false;
    }
    return true;
}

// Helper function to compare two arrays for same elements (order-insensitive)
function arraysContainSameElements(arr1, arr2) {
    if (arr1.length !== arr2.length) return false;
    const sortedArr1 = [...arr1].sort();
    const sortedArr2 = [...arr2].sort();
    return arraysAreEqual(sortedArr1, sortedArr2);
}

// New helper function to populate completedMixes
function populateCompletedMixes() {
    // Ensure completedMixes exists as an array of arrays
    if (!gameState.completedMixes) {
        gameState.completedMixes = [];
    }
    for (const colorId in colorConfig) {
        const config = colorConfig[colorId];
        const state = gameState.colors[colorId];
        // Only add if color is unlocked and has components
        if (state && state.unlocked && config.components && config.components.length > 0) {
            // Components array is already sorted when assigned in generateAIColor and getDefaultColorConfig
            const sortedComponents = [...config.components].sort(); // Create a new sorted array to avoid modifying original config.components
            if (!gameState.completedMixes.some(existingMix => arraysContainSameElements(existingMix, sortedComponents))) {
                gameState.completedMixes.push(sortedComponents);
            }
        }
    }
}

function getDefaultColorConfig() {
    return {
        red:    { name: 'Red',    rarity: 'Common',   baseProduction: 1,    baseCost: 8,   costMultiplier: 1.18, css: '#FF0000' },
        green:  { name: 'Green',  rarity: 'Common',   baseProduction: 1.4,  baseCost: 13,   costMultiplier: 1.19, css: '#00FF00' },
        blue:   { name: 'Blue',   rarity: 'Common',   baseProduction: 1.6,  baseCost: 20,   costMultiplier: 1.20, css: '#0000FF' },
        black:  { name: 'Black',  rarity: 'Epic',     baseProduction: 150,  baseCost: 500,  costMultiplier: 1.5, css: '#000000' },
        yellow: { name: 'Yellow', rarity: 'Uncommon', baseProduction: 15,   baseCost: 700, costMultiplier: 1.14, css: '#FFFF00', components: ['red', 'green'].sort() },
        purple: { name: 'Purple', rarity: 'Uncommon', baseProduction: 18,   baseCost: 1200, costMultiplier: 1.21, css: '#FF00FF', components: ['blue', 'red'].sort() },
        cyan:   { name: 'Cyan',   rarity: 'Uncommon', baseProduction: 21,   baseCost: 1500, costMultiplier: 1.22, css: '#00FFFF', components: ['blue', 'green'].sort() },
        white:  { name: 'White',  rarity: 'Rare',     baseProduction: 100,  baseCost: 25000, costMultiplier: 1.25, css: '#ffffff', components: ['cyan', 'yellow'].sort() }, // Simplified from 3
        rainbow: { name: 'Rainbow', rarity: 'Mythic', baseProduction: 0, baseCost: Infinity, costMultiplier: 1, css: '#888888', isSpecial: true },
    };
}

let colorConfig = getDefaultColorConfig();
let gameState = {};
let aiGeneratingColor = false; // New flag to indicate generation in progress
let scrollToBottomOnNextColorsOpen = false; // New flag to scroll Colors tab to bottom after mixing

// Tutorial state (runtime-only helper flag)
let tutorialFinalPending = false;

// --- COLOR NAME LIST (EXTERNAL) --- //
let colorNameList = null;
let colorNameListPromise = null;

async function ensureColorNameListLoaded() {
    if (colorNameList) return colorNameList;
    if (!colorNameListPromise) {
        colorNameListPromise = fetch('https://unpkg.com/color-name-list@14.34.0/dist/colornames.json')
            .then(r => r.json())
            .then(data => {
                colorNameList = Array.isArray(data) ? data : [];

                // Inject a virtual name "Sandevistan" so the local generator can choose it
                // without adding it to the persistent colorConfig database.
                try {
                    const hasSandevistan = colorNameList.some(e => e && e.name && e.name.toLowerCase() === 'sandevistan');
                    if (!hasSandevistan) {
                        colorNameList.push({ name: 'Sandevistan', hex: '#48f096' });
                    }
                } catch (e) {
                    console.warn('Failed to inject Sandevistan into colorNameList:', e);
                }

                return colorNameList;
            })
            .catch(err => {
                console.error('Failed to load color name list:', err);
                colorNameList = [];
                // Even if loading fails, ensure Sandevistan exists in fallback list
                colorNameList.push({ name: 'Sandevistan', hex: '#48f096' });
                return colorNameList;
            });
    }
    return colorNameListPromise;
}

function hexToRgbArraySafe(hex) {
    if (!hex || typeof hex !== 'string') return [0, 0, 0];
    if (!hex.startsWith('#')) return [0, 0, 0];
    const clean = hex.trim();
    if (clean.length === 4) {
        const r = clean[1] + clean[1];
        const g = clean[2] + clean[2];
        const b = clean[3] + clean[3];
        return [parseInt(r, 16) || 0, parseInt(g, 16) || 0, parseInt(b, 16) || 0];
    }
    if (clean.length < 7) return [0, 0, 0];
    const r = parseInt(clean.slice(1, 3), 16);
    const g = parseInt(clean.slice(3, 5), 16);
    const b = parseInt(clean.slice(5, 7), 16);
    return [isNaN(r) ? 0 : r, isNaN(g) ? 0 : g, isNaN(b) ? 0 : b];
}

function colorDistanceSq(rgb1, rgb2) {
    const dr = rgb1[0] - rgb2[0];
    const dg = rgb1[1] - rgb2[1];
    const db = rgb1[2] - rgb2[2];
    return dr * dr + dg * dg + db * db;
}

async function getClosestNamedColor(targetHex) {
    await ensureColorNameListLoaded();
    if (!colorNameList || colorNameList.length === 0) {
        return { name: 'Unknown Color', hex: targetHex };
    }
    const targetRgb = hexToRgbArraySafe(targetHex);
    let best = colorNameList[0];
    let bestDist = Infinity;

    for (const entry of colorNameList) {
        if (!entry.hex) continue;
        const rgb = hexToRgbArraySafe(entry.hex);
        const dist = colorDistanceSq(targetRgb, rgb);
        if (dist < bestDist) {
            bestDist = dist;
            best = entry;
        }
    }
    return { name: best.name || 'Unknown Color', hex: best.hex || targetHex };
}

// --- RARITY / STAT GENERATION HELPERS --- //
function assignBaseRarity(preLegendaryAllowed = true) {
    // Early-game rarity distribution for non-legendary results
    // Common reduced, higher chance for Uncommon/Rare/Epic
    // Common ~35%, Uncommon ~30%, Rare ~20%, Epic ~15%
    const roll = Math.random() * 100;
    if (roll < 35) return 'Common';
    if (roll < 65) return 'Uncommon';
    if (roll < 85) return 'Rare';
    return 'Epic';
}

function assignRarityForNewColor(baseProductionAtMax, parentRarities = [], allowLegendarySystem = true) {
    // If player level system is unlocked, use level-based chances
    if (gameState.transparencyUpgrades.transparentRed) {
        const chances = getRarityChances(gameState.level);
        const r = Math.random() * 100;
        if (r < chances.divine) return 'Divine';
        if (r < chances.divine + chances.mythic) return 'Mythic';
        if (r < chances.divine + chances.mythic + chances.legendary) return 'Legendary';
        if (r < chances.divine + chances.mythic + chances.legendary + chances.epic) return 'Epic';
        // fallback to base distribution
        return assignBaseRarity(false);
    }

    // Pre-level system Legendary logic (same thresholds/chances as guide)
    if (allowLegendarySystem && baseProductionAtMax >= 1_000_000_000) {
        let legendaryChance = 0;
        const rareCount = parentRarities.filter(r => r === 'Rare').length;
        const epicCount = parentRarities.filter(r => r === 'Epic').length;
        const totalParents = parentRarities.length;

        if (totalParents === 2) {
            if (parentRarities.includes('Rare') && parentRarities.includes('Epic')) {
                legendaryChance = 0.03;
            } else if (rareCount === 2) {
                legendaryChance = 0.01;
            } else if (epicCount === 2) {
                legendaryChance = 0.05;
            }
        } else if (totalParents === 3) {
            const commonUncommonCount = parentRarities.filter(r => r === 'Common' || r === 'Uncommon').length;
            if (commonUncommonCount >= 1 && rareCount >= 1 && epicCount >= 1) {
                legendaryChance = 0.035;
            } else if (commonUncommonCount >= 1 && rareCount >= 2) {
                legendaryChance = 0.015;
            } else if (commonUncommonCount >= 1 && epicCount >= 2) {
                legendaryChance = 0.055;
            } else if (epicCount >= 1 && rareCount >= 2) {
                legendaryChance = 0.045;
            } else if (rareCount === 3) {
                legendaryChance = 0.02;
            } else if (epicCount === 3) {
                legendaryChance = 0.07;
            }
        }

        if (legendaryChance > 0 && Math.random() < legendaryChance) {
            return 'Legendary';
        }
    }

    // If no legendary hit, use base distribution
    return assignBaseRarity(true);
}

const rarityOrder = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Divine"];

/**
 * Ensures a minimum rarity based on the number of words in the color's name.
 * 3 words  -> at least Uncommon
 * 4 words  -> at least Rare
 * 5+ words -> at least Epic
 * Does not force above Epic, so Legendary/Mythic/Divine chances remain unchanged.
 */
function enforceNameMinRarity(name, currentRarity) {
    const words = (name || '').trim().split(/\s+/).filter(Boolean);
    const count = words.length;

    if (count < 3) return currentRarity;

    const currentIndex = rarityOrder.indexOf(currentRarity);
    if (currentIndex === -1) return currentRarity;

    let minRarity = null;
    if (count === 3) {
        minRarity = 'Uncommon';
    } else if (count === 4) {
        minRarity = 'Rare';
    } else if (count >= 5) {
        minRarity = 'Epic';
    }

    if (!minRarity) return currentRarity;

    const minIndex = rarityOrder.indexOf(minRarity);
    if (minIndex === -1) return currentRarity;

    // Never push beyond current rarity; Legendary+ stay as rolled.
    const finalIndex = Math.max(currentIndex, minIndex);
    return rarityOrder[finalIndex] || currentRarity;
}

function deriveBaseProductionAndCostFromTargetMax(targetMaxLevelProduction) {
    const maxLevel = getMaxLevel();
    const levelMultiplier = Math.pow(1.1, maxLevel - 1) * maxLevel;

    // Estimate global multipliers similarly to generateAIColor before
    let globalMultiplier = 1;
    if (gameState.rebirthUpgrades.maxGreen) globalMultiplier *= 1.5;
    if (gameState.rebirthUpgrades.maxYellow) globalMultiplier *= 2;
    if (gameState.rainbowUpgrades.crimson) globalMultiplier *= 1.5;
    if (gameState.rainbowUpgrades.grey) globalMultiplier *= 1.5;
    if (gameState.transparencyUpgrades.transparentGreen) globalMultiplier *= 1.5;
    if (gameState.transparencyUpgrades.transparentBlue) globalMultiplier *= 2;

    const baseProduction = Math.max(0.001, targetMaxLevelProduction / (levelMultiplier * globalMultiplier));
    // For mixer results we want fairly efficient but not free upgrades: 35–45x production
    const costMultiplierFactor = 35 + Math.random() * 10;
    const baseCost = baseProduction * costMultiplierFactor;

    return { baseProduction, baseCost };
}

function sanitizeGeneratedIdFromName(name) {
    const baseId = (name || 'color').toLowerCase().replace(/[^a-z0-9]/g, '');
    let newId = baseId || 'color';
    let suffixNum = 1;
    while (colorConfig[newId] && suffixNum < 100) {
        suffixNum++;
        newId = `${baseId || 'color'}_${suffixNum}`;
    }
    if (colorConfig[newId]) {
        return null;
    }
    return { id: newId, suffixNum };
}
let isFirstVisit = false;

let settings = {
    useAlternativeMix: false,
    showRgb: false,
    showScientific: false,
    hideMixedColors: false,
    mobileMixerSort: 'default',
    mixerSort: 'default',               // Persist last chosen "Sort by" for the Mixer (desktop)
    musicVolume: 0.2,
    similarSortReferenceHex: null,
    similarSortReferenceName: null,
    indexColumns: 6,
    indexSort: 'name_asc',              // Persist last chosen "Sort by" for Index modal
    indexSearch: ''                     // Persist last search string for Index modal
};

function getDefaultGameState() {
    const defaultState = {
        chroma: 0,
        colors: {},
        completedMixes: [], // Now stores arrays of strings, e.g., [['red', 'green']]
        rebirthPoints: 0,
        timesRebirthed: 0,
        hasMixedOnce: false, // Add this to track if a mix has ever happened
        randomColorCooldown: 0, // NEW: Cooldown is part of the state now
        rebirthUpgrades: {
            maxRed: false,
            maxGreen: false,
            maxBlue: false,
            maxYellow: false,
            maxCyan: false,
            maxPurple: false,
            maxWhite: false,
            maxBlack: false,
            maxBrown: false,
            maxGrey: false,
            maxCrimson: false,
            maxPink: false,
        },
        rainbowPoints: 0,
        timesRainbowed: 0,
        rainbowUpgrades: {
            brown: false,
            grey: false,
            crimson: false,
            pink: false,
        },
        transparencyPoints: 0,
        timesTransformed: 0,
        hasUnlockedTransparency: false, // NEW: Track if transparency has ever been unlocked
        transparencyUpgrades: {
            transparentRed: false,
            transparentGreen: false,
            transparentBlue: false,
            transparentWhite: false,
        },
        favoriteColorName: null,
        favoriteColorHex: null,
        favoriteColorChosen: false,
        favoriteRewardClaimed: false,
        initialFavoriteColorName: null,
        tutorialActive: false,
        tutorialStage: 0,
        tutorialCompleted: false,
        level: 1,
        xp: 0,
        settings: {
            useAlternativeMix: false,
            showRgb: false, 
            showScientific: false,
            hideMixedColors: false,
            mobileMixerSort: 'default', // NEW
            musicVolume: 0.2, // NEW
            similarSortReferenceHex: null,
            similarSortReferenceName: null,
            indexColumns: 6
        }
    };
    for (const id in colorConfig) {
        defaultState.colors[id] = {
            level: 0,
            unlocked: ['red', 'green', 'blue'].includes(id),
            shiny: false
        };
    }
    defaultState.colors.red.level = 1;
    return defaultState;
}

// --- DOM ELEMENTS --- //
const chromaTotalEl = document.getElementById('chroma-total');
const chromaPerSecondEl = document.getElementById('chroma-per-second');
const colorListEl = document.getElementById('color-list');
const mixerSlots = [
    document.getElementById('mixer-slot-1'), 
    document.getElementById('mixer-slot-2'),
    document.getElementById('mixer-slot-3')
];
const mixButton = document.getElementById('mix-button');
const mixerMessageEl = document.getElementById('mixer-message');
const draggableColorsContainerEl = document.getElementById('draggable-colors-container');
const mixerSortEl = document.getElementById('mixer-sort');
const rebirthButtonEl = document.getElementById('rebirth-button');
const rebirthRequirementEl = document.getElementById('rebirth-requirement');
const rebirthPointsTotalEl = document.getElementById('rebirth-points-total');
const rebirthUpgradesListEl = document.getElementById('rebirth-upgrades-list');

const randomColorButton = document.getElementById('random-color-button');
const randomColorDescription = document.querySelector('.random-color-description');
const backgroundMusic = document.getElementById('background-music'); 

// Rainbow DOM Elements
const rainbowTabBtn = document.getElementById('rainbow-tab-btn');
const rainbowButtonEl = document.getElementById('rainbow-button');
const rainbowRequirementEl = document.getElementById('rainbow-requirement');
const rainbowPointsTotalEl = document.getElementById('rainbow-points-total');
const rainbowUpgradesContainerEl = document.getElementById('rainbow-upgrades-container');
const rainbowUpgradesListEl = document.getElementById('rainbow-upgrades-list');

// Transparency DOM Elements
const transparencyTabBtn = document.getElementById('transparency-tab-btn');
const transparencyButtonEl = document.getElementById('transparency-button');
const transparencyRequirementEl = document.getElementById('transparency-requirement');
const transparencyPointsTotalEl = document.getElementById('transparency-points-total');
const transparencyUpgradesContainerEl = document.getElementById('transparency-upgrades-container');
const transparencyUpgradesListEl = document.getElementById('transparency-upgrades-list');

// Level System DOM Elements
const levelSystemContainer = document.getElementById('level-system-container');
const playerLevelEl = document.getElementById('player-level');
const xpBarEl = document.getElementById('xp-bar');
const xpTextEl = document.getElementById('xp-text');
const epicChanceEl = document.getElementById('epic-chance');
const legendaryChanceEl = document.getElementById('legendary-chance');
const mythicChanceEl = document.getElementById('mythic-chance');
const divineChanceEl = document.getElementById('divine-chance');
const tooltipEl = document.getElementById('tooltip'); // Tooltip element

const settingsButton = document.getElementById('settings-button');
const settingsModal = document.getElementById('settings-modal');
const settingsCloseButton = settingsModal.querySelector('.modal-close-button');
const volumeSlider = document.getElementById('volume-slider'); // NEW
const favoriteSettingsNameEl = document.getElementById('favorite-color-display-name');
const favoriteSettingsSwatchEl = document.getElementById('favorite-color-swatch-settings');
const settingClickMixCheckbox = document.getElementById('setting-click-mix');
const settingShowRgbCheckbox = document.getElementById('setting-show-rgb'); 
const settingScientificNotationCheckbox = document.getElementById('setting-scientific-notation'); 
const settingHideMixedCheckbox = document.getElementById('setting-hide-mixed');
const scrollToBottomBtn = document.getElementById('scroll-to-bottom-btn'); // NEW
const scrollToTopBtn = document.getElementById('scroll-to-top-btn'); // NEW

 // Index modal DOM
const indexButton = document.getElementById('index-button');
const indexModal = document.getElementById('index-modal');
const indexCloseButton = document.getElementById('index-close-button');
const indexSortSelect = document.getElementById('index-sort-select');
const indexResetButton = document.getElementById('index-reset-button');
const indexSearchInput = document.getElementById('index-search-input');
const indexGridEl = document.getElementById('index-grid');
const indexShowMoreButton = document.getElementById('index-show-more-button');
const indexGridView = document.getElementById('index-grid-view');
const indexDetailView = document.getElementById('index-detail-view');
const indexDetailContent = document.getElementById('index-detail-content');
const indexBackToGridButton = document.getElementById('index-back-to-grid');
const indexToolbar = document.getElementById('index-toolbar');

// Guide Modal Elements
const guideButton = document.getElementById('guide-button');
const guideModal = document.getElementById('guide-modal');
const guideCloseButton = guideModal.querySelector('.modal-close-button');
const guideMainMenu = document.getElementById('guide-main-menu');
const guideContentSections = guideModal.querySelectorAll('.guide-content-section');
const guideMenuButtons = guideModal.querySelectorAll('.guide-menu-button');
const guideBackButtons = guideModal.querySelectorAll('.guide-back-button');

// Offline Earnings Modal Elements
const offlineEarningsModal = document.getElementById('offline-earnings-modal');
const offlineTimeEl = document.getElementById('offline-time');
const offlineMoneyEl = document.getElementById('offline-money');
const offlineAcceptButton = document.getElementById('offline-accept-button');

// Favorite color modals
const favoritePickerModal = document.getElementById('favorite-color-modal');
const favoriteSearchInput = document.getElementById('favorite-color-search');
const favoriteResultsContainer = document.getElementById('favorite-color-results');
const favoriteReadyButton = document.getElementById('favorite-color-ready-button');
const favoriteRewardModal = document.getElementById('favorite-reward-modal');
const favoriteRewardTextEl = document.getElementById('favorite-reward-text');
const favoriteRewardExtraEl = document.getElementById('favorite-reward-extra');
const favoriteRewardAcceptButton = document.getElementById('favorite-reward-accept-button');

// Tutorial DOM elements
const tutorialPanel = document.getElementById('tutorial-panel');
const tutorialTextEl = document.getElementById('tutorial-text');
const tutorialCompleteModal = document.getElementById('tutorial-complete-modal');
const tutorialCompleteOkButton = document.getElementById('tutorial-complete-ok');

let selectedFavoriteColorName = null;
let selectedFavoriteColorHex = null;
let pendingFavoriteRewardText = '';
let pendingFavoriteRewardExtra = '';

let similarSortReferenceHex = null;
let similarSortReferenceName = null;

const INDEX_SAVE_KEY = 'idleColorsIndex';
let colorIndexStats = {}; // keyed by lowercased color name
let indexUnlockCounter = 0;
let indexVisibleCount = 300;
let indexSortMode = 'name_asc';
let indexSearchQuery = '';
let indexSimilarReferenceHex = null;

// --- GAME LOGIC --- //
function getMaxLevel() {
    let level = BASE_MAX_LEVEL;
    if (gameState.rebirthUpgrades.maxBlue) level = 12;
    if (gameState.rainbowUpgrades.grey) level = 15;
    if (gameState.rebirthUpgrades.maxGrey) level += 2;
    if (gameState.transparencyUpgrades.transparentWhite) level += 3;
    return level;
}
function getMixerUnlockLevel() {
    if (gameState.transparencyUpgrades.transparentWhite) return 6;
    if (gameState.rainbowUpgrades.grey) return 7;
    return gameState.rebirthUpgrades.maxGreen ? 8 : getMaxLevel();
}

function getProduction(id) {
    const color = gameState.colors[id];
    if (color.level === 0) return 0;
    const config = colorConfig[id];
    let baseProduction = config.baseProduction * Math.pow(1.1, color.level - 1) * color.level;
    
    // Apply rarity multipliers
    let rarityMultiplier = 1.0; // Default for Common/Uncommon
    if (config.rarity === 'Rare') {
        rarityMultiplier = 1.4;
    } else if (config.rarity === 'Epic') {
        rarityMultiplier = 2.0;
    } else if (config.rarity === 'Legendary') {
        rarityMultiplier = 4.5;
    } else if (config.rarity === 'Mythic') { // NEW
        rarityMultiplier = 7.0;
    } else if (config.rarity === 'Divine') { // NEW
        rarityMultiplier = 20.0;
    }
    baseProduction *= rarityMultiplier;

    // Apply shiny bonus
    if (color.shiny) {
        baseProduction *= 1.5;
    }
    
    // Apply Max Green bonus
    if (gameState.rebirthUpgrades.maxGreen) {
        baseProduction *= 1.5;
    }

    // Apply Max Bright Red bonus
    if (gameState.rebirthUpgrades.maxBrightRed) {
        baseProduction *= 1.25;
    }

    // Apply Max Yellow bonus
    if (gameState.rebirthUpgrades.maxYellow) {
        baseProduction *= 2;
    }
    
    // Apply Crimson bonus
    if (gameState.rainbowUpgrades.crimson) {
        baseProduction *= 1.5;
    }

    // Apply Grey bonus
    if (gameState.rainbowUpgrades.grey) {
        baseProduction *= 1.5;
    }

    // Apply Transparent Green bonus
    if (gameState.transparencyUpgrades.transparentGreen) {
        baseProduction *= 1.5;
    }

    // Apply Transparent Blue bonus
    if (gameState.transparencyUpgrades.transparentBlue) {
        baseProduction *= 2;
    }

    return baseProduction;
}

function getUpgradeCost(id) {
    const color = gameState.colors[id];
    const config = colorConfig[id];
    let cost = Math.ceil(config.baseCost * Math.pow(config.costMultiplier, color.level));
    
    // Apply shiny discount
    if (color.shiny) {
        cost *= 0.7;
    }
    
    // Apply legendary cost increase
    if (config.rarity === 'Legendary') {
        cost *= 1.2;
    }
    
    return Math.max(1, Math.ceil(cost)); // NEW: ensure cost is at least 1 and an integer
}

function getInitialColorLevel() {
    let level = 1;
    // Stacking level bonuses
    if (gameState.rebirthUpgrades.maxRed) level += 1;
    if (gameState.rebirthUpgrades.maxBrightGreen) level += 1;
    if (gameState.rebirthUpgrades.maxBrown) level += 2;
    return level;
}

function upgradeColor(id) {
    const color = gameState.colors[id];
    if (color.level >= getMaxLevel()) {
        showNotification(`'${colorConfig[id].name}' is at max level!`);
        return;
    }
    const cost = getUpgradeCost(id);
    if (gameState.chroma >= cost) {
        gameState.chroma -= cost;
        color.level++;
        addXP(0.05);
        playUpgradeSound();
        // Update the specific card instead of full UI for better performance
        const card = document.getElementById(`color-card-${id}`);
        if(card) {
            const totalCPS = calculateTotalCPS(); // Recalculate for percentage
            updateColorCard(id, colorConfig[id], color, totalCPS, card);
        }

        // Tutorial progression: check if at least 2 colors are level 10+
        if (gameState.tutorialActive && gameState.tutorialStage === 1) {
            const highLevelCount = Object.values(gameState.colors).filter(c => c.unlocked && c.level >= 10).length;
            if (highLevelCount >= 2) {
                setTutorialStage(2);
            }
        }
    }
}

function calculateTotalCPS() {
    return Object.keys(gameState.colors).reduce((total, id) => {
        if (gameState.colors[id].unlocked) {
            return total + getProduction(id);
        }
        return total;
    }, 0);
}

// Add this helper function
function delayedResetMixerUI() {
    // Delay slightly before clearing the mixer, so message is visible
    setTimeout(() => {
        resetMixerUI();
        // No need to updateUI here, main loop does it for all UI
    }, 2000); // 2 seconds delay
}

function clearMixerSlotsAndMessageAfterDelay() {
    // New function to handle clearing the success message after a delay.
    // The slots are cleared instantly elsewhere.
    setTimeout(() => {
        mixerMessageEl.textContent = "";
    }, 2000);
}

function resetMixerUI(clearMessage = true) {
    const numSlots = gameState.rebirthUpgrades.maxWhite ? 3 : 2;
    mixerSlots.forEach((slot, index) => {
        if (index < numSlots) {
            slot.textContent = `Drop Color ${index + 1}`;
            slot.style.backgroundColor = '';
            slot.style.color = '';
            delete slot.dataset.colorId;
            slot.style.display = 'flex';
        } else {
            slot.style.display = 'none';
        }
    });
    // Ensure the second plus sign is only visible if 3 slots are active
    document.getElementById('plus-sign-2').style.display = gameState.rebirthUpgrades.maxWhite ? 'inline-block' : 'none';
    mixButton.disabled = true;
    mixButton.textContent = "Mix";
    if (clearMessage) {
        mixerMessageEl.textContent = "";
    }
}

/**
 * Converts a hex color string to an RGB array.
 * @param {string} hex - The hex color string (e.g., "#FF00FF").
 * @returns {number[]} An array [r, g, b].
 */
function hexToRgbArray(hex) {
    if (!hex || hex.length < 7) return [0, 0, 0];
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b];
}

/**
 * Converts an RGB array to a hex color string.
 * @param {number[]} rgb - An array [r, g, b].
 * @returns {string} The hex color string (e.g., "#FF00FF").
 */
function rgbArrayToHex(rgb) {
    return '#' + rgb.map(x => {
        const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16); // Clamp values and round
        return hex.length === 1 ? '0' + hex : hex;
    }).join('');
}

/**
 * Calculates the average hex color from a list of color IDs.
 * @param {string[]} colorIds - An array of color IDs from colorConfig.
 * @returns {string} The averaged hex color string.
 */
function getAverageHexColor(colorIds) {
    if (colorIds.length === 0) return '#000000';

    let totalR = 0;
    let totalG = 0;
    let totalB = 0;

    colorIds.forEach(id => {
        const hex = colorConfig[id].css;
        const [r, g, b] = hexToRgbArray(hex);
        totalR += r;
        totalG += g;
        totalB += b;
    });

    const numColors = colorIds.length;
    const avgR = totalR / numColors;
    const avgG = totalG / numColors;
    const avgB = totalB / numColors;

    return rgbArrayToHex([avgR, avgG, avgB]);
}

/**
 * Gets the hue from a hex color string.
 * @param {string} hex The hex color string.
 * @returns {number} Hue value from 0 to 360.
 */
function getHue(hex) {
    const [r, g, b] = hexToRgbArray(hex).map(c => c / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;

    if (max === min) {
        return 0; // achromatic
    }

    const d = max - min;
    switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
    }

    h /= 6;
    return h * 360;
}

async function generateAIColor(id1, id2, id3 = null) {
    // Now a fully local generator that uses the external color-name list
    // for naming, but no AI services.
    aiGeneratingColor = true;
    updateRandomColorButton();
    mixButton.disabled = true;
    mixButton.textContent = "Generating...";
    mixerMessageEl.textContent = "Attempting a new combination...";
    mixerMessageEl.style.color = "var(--font-color)";

    try {
        // Add a short delay so the "Generating..." state is visible
        await new Promise(resolve => setTimeout(resolve, 250));
        const parent1 = colorConfig[id1];
        const parent2 = colorConfig[id2];
        const parent3 = id3 ? colorConfig[id3] : null;

        if (!parent1 || !parent2 || (id3 && !parent3)) {
            throw new Error("Invalid parent colors.");
        }

        const componentIds = id3 ? [id1, id2, id3] : [id1, id2];

        // Compute theoretical max-level production for each parent (without shiny)
        const getProductionAtMaxLevel = (id) => {
            const maxLevel = getMaxLevel();
            if (maxLevel === 0) return 0;
            const cfg = colorConfig[id];

            let baseProd = cfg.baseProduction * Math.pow(1.1, maxLevel - 1) * maxLevel;

            let rarityMultiplier = 1.0;
            if (cfg.rarity === 'Rare') rarityMultiplier = 1.4;
            else if (cfg.rarity === 'Epic') rarityMultiplier = 2.0;
            else if (cfg.rarity === 'Legendary') rarityMultiplier = 4.5;
            else if (cfg.rarity === 'Mythic') rarityMultiplier = 7.0;
            else if (cfg.rarity === 'Divine') rarityMultiplier = 20.0;
            baseProd *= rarityMultiplier;

            if (gameState.rebirthUpgrades.maxGreen) baseProd *= 1.5;
            if (gameState.rebirthUpgrades.maxYellow) baseProd *= 2;
            if (gameState.rainbowUpgrades.crimson) baseProd *= 1.5;
            if (gameState.rainbowUpgrades.grey) baseProd *= 1.5;
            if (gameState.transparencyUpgrades.transparentGreen) baseProd *= 1.5;
            if (gameState.transparencyUpgrades.transparentBlue) baseProd *= 2;

            return baseProd;
        };

        const p1Max = getProductionAtMaxLevel(id1);
        const p2Max = getProductionAtMaxLevel(id2);
        let targetMax;
        if (parent3) {
            const p3Max = getProductionAtMaxLevel(id3);
            targetMax = (p1Max + p2Max + p3Max) * 0.9;
        } else {
            targetMax = (p1Max + p2Max) * 1.1;
        }

        const { baseProduction, baseCost } = deriveBaseProductionAndCostFromTargetMax(targetMax);
        const calculatedHex = getAverageHexColor(componentIds);

        // Rarity using pre-level / level system logic, with legendary check
        const parentRarities = componentIds.map(id => colorConfig[id].rarity);
        let rarity = assignRarityForNewColor(targetMax, parentRarities, true);

        const named = await getClosestNamedColor(calculatedHex);
        // Enforce minimum rarity floor based on name length (does not affect Legendary+)
        rarity = enforceNameMinRarity(named.name, rarity);

        const idInfo = sanitizeGeneratedIdFromName(named.name);
        if (!idInfo || idInfo.suffixNum > 1) {
            mixerMessageEl.textContent = "You already have color with that name. Try mixing other colors with each other instead of just spamming the same one!";
            mixerMessageEl.style.color = 'var(--accent-color)';
            return;
        }
        let displayName = named.name;

        const newColorData = {
            name: displayName,
            rarity,
            baseProduction: Number(baseProduction),
            baseCost: Math.max(1, Number(baseCost)),
            costMultiplier: 1.2 + (Object.keys(colorConfig).length * 0.01),
            css: calculatedHex,
            components: [...componentIds].sort()
        };

        const initialLevel = getInitialColorLevel();
        let isShiny = gameState.rebirthUpgrades.maxCyan && Math.random() < 0.05;
        if (gameState.transparencyUpgrades.transparentWhite && Math.random() < 0.025) {
            isShiny = true;
        }

        colorConfig[idInfo.id] = newColorData;
        gameState.colors[idInfo.id] = { level: initialLevel, unlocked: true, shiny: isShiny };

        const newMixedComponents = [...componentIds].sort();
        if (!gameState.completedMixes) gameState.completedMixes = [];
        if (!gameState.completedMixes.some(existingMix => arraysContainSameElements(existingMix, newMixedComponents))) {
            gameState.completedMixes.push(newMixedComponents);
        }

        const shinyText = isShiny ? ' (Shiny!)' : '';
        const rarityText = rarity === 'Legendary' || rarity === 'Mythic' || rarity === 'Divine' ? ` (${rarity}!)` : '';
        mixerMessageEl.textContent = `Success! You discovered ${newColorData.name}!${shinyText}${rarityText}`;

        // INDEX: record discovery
        recordColorIndexDiscovery(newColorData.name, calculatedHex, getProduction(idInfo.id), rarity);
        mixerMessageEl.style.color = 'var(--rarity-uncommon)';
        scrollToBottomOnNextColorsOpen = true; // Scroll to bottom next time Colors tab is opened

        if (gameState.transparencyUpgrades.transparentRed) {
            const xpGained = Math.floor(Math.random() * 3) + 1; // 1 to 3 xp
            addXP(xpGained);
        }

        resetMixerUI(false);
        playDiscoverySound();
        launchConfetti();

        // Tutorial progression: mixing completed via generated color
        if (gameState.tutorialActive && gameState.tutorialStage === 4) {
            onTutorialMixCompleted();
        }
    } catch (error) {
        console.error("Generation Error:", error);
        mixerMessageEl.textContent = "Failed to create a new color. Please try again. Error: " + error.message;
        mixerMessageEl.style.color = 'var(--accent-color)';
    } finally {
        aiGeneratingColor = false;
        // Clear any temporary mixer slot locks after generation completes
        mixerSlots.forEach(slot => {
            if (slot && slot.dataset) {
                delete slot.dataset.locked;
            }
        });
        updateRandomColorButton();
        if (mixerMessageEl.textContent.startsWith("Success!")) {
            clearMixerSlotsAndMessageAfterDelay();
        } else {
            delayedResetMixerUI();
        }
    }
}

async function generateRandomColor() {
    if (!gameState.rebirthUpgrades.maxPurple || aiGeneratingColor || gameState.randomColorCooldown > 0) return;

    // Set the cooldown immediately when the button is clicked
    let cooldown = 150;
    if (gameState.rebirthUpgrades.maxCrimson) cooldown = 110;
    if (gameState.rebirthUpgrades.maxBrightRed) cooldown -= 10;
    if (gameState.transparencyUpgrades.transparentWhite) cooldown = 40;
    gameState.randomColorCooldown = cooldown;

    aiGeneratingColor = true;
    updateRandomColorButton();

    try {
        // Short delay so "Generating..." is visible
        await new Promise(resolve => setTimeout(resolve, 500));

        const randomHex = getRandomHexColor();

        // Scale target power around the current best color
        let bestProduction = 0;
        for (const id in gameState.colors) {
            const state = gameState.colors[id];
            if (state && state.unlocked) {
                const prod = getProduction(id);
                if (prod > bestProduction) bestProduction = prod;
            }
        }
        // Fallback if no production yet
        if (bestProduction <= 0) {
            const recentColors = Object.values(colorConfig).slice(-5);
            const avgBaseProd = recentColors.reduce((sum, c) => sum + c.baseProduction, 0) / (recentColors.length || 1);
            bestProduction = (avgBaseProd || 50) * getMaxLevel();
        }

        const variance = 0.9 + Math.random() * 0.7; // 0.9x to 1.6x
        const targetMax = bestProduction * variance;

        const { baseProduction, baseCost } = deriveBaseProductionAndCostFromTargetMax(targetMax);

        // Rarity logic for random colors
        let rarity = assignRarityForNewColor(targetMax, [], false);

        const named = await getClosestNamedColor(randomHex);
        // Enforce minimum rarity floor based on name length (does not affect Legendary+)
        rarity = enforceNameMinRarity(named.name, rarity);

        const idInfo = sanitizeGeneratedIdFromName(named.name);
        if (!idInfo || idInfo.suffixNum > 1) {
            showNotification("You already have color with that name. Try mixing other colors with each other instead of just spamming the same one!");
            gameState.randomColorCooldown = 0;
            return;
        }
        let displayName = named.name;

        const newColorData = {
            name: displayName,
            rarity,
            baseProduction: Number(baseProduction),
            baseCost: Math.max(1, Number(baseCost)),
            costMultiplier: 1.2 + (Object.keys(colorConfig).length * 0.01),
            css: randomHex,
            components: []
        };

        const initialLevel = getInitialColorLevel();
        let isShiny = gameState.rebirthUpgrades.maxCyan && Math.random() < 0.05;
        if (gameState.transparencyUpgrades.transparentWhite && Math.random() < 0.025) {
            isShiny = true;
        }

        colorConfig[idInfo.id] = newColorData;
        gameState.colors[idInfo.id] = { level: initialLevel, unlocked: true, shiny: isShiny };

        const shinyText = isShiny ? ' (Shiny!)' : '';
        showNotification(`Random discovery! You found ${newColorData.name}!${shinyText}`);

        // INDEX: record discovery
        recordColorIndexDiscovery(newColorData.name, randomHex, getProduction(idInfo.id), rarity);

        if (gameState.transparencyUpgrades.transparentRed) {
            const xpGained = Math.floor(Math.random() * 3) + 5; // 5 to 7 XP
            addXP(xpGained);
        }

        playDiscoverySound();
        launchConfetti();
        delayedResetMixerUI();
    } catch (error) {
        console.error("Random Color Generation Error:", error);
        showNotification("Failed to generate random color. Please try again. Error: " + error.message);
        gameState.randomColorCooldown = 0;
    } finally {
        setTimeout(() => {
            aiGeneratingColor = false;
            updateRandomColorButton();
        }, 2000);
    }
}

async function mixColors() {
    const id1 = mixerSlots[0].dataset.colorId;
    const id2 = mixerSlots[1].dataset.colorId;
    const id3 = gameState.rebirthUpgrades.maxWhite && mixerSlots[2] ? mixerSlots[2].dataset.colorId : null;
    
    // Console log to debug mixer inputs
    console.log(`Mixer inputs: id1=${id1}, id2=${id2}, id3=${id3}`);

    // Ensure at least two colors are selected
    if (!id1 || !id2) {
        mixerMessageEl.textContent = "Please select at least two colors to mix.";
        mixerMessageEl.style.color = 'var(--accent-color)';
        delayedResetMixerUI();
        return;
    }
    
    // Check for triple same color if 3 slots are active
    if (id3 && id1 === id2 && id2 === id3) {
        mixerMessageEl.textContent = "Cannot mix three of the same color!";
        mixerMessageEl.style.color = 'var(--accent-color)';
        delayedResetMixerUI();
        return;
    }

    // Create a sorted array for the current combination. Includes id3 if present.
    const currentMixComponents = id3 ? [id1, id2, id3] : [id1, id2];
    const sortedCurrentMixComponents = [...currentMixComponents].sort(); // Create new sorted array for comparison

    // Check if the combination has already been discovered (predefined or AI-generated)
    if (gameState.completedMixes && gameState.completedMixes.some(existingMix => arraysContainSameElements(existingMix, sortedCurrentMixComponents))) {
        mixerMessageEl.textContent = "You've already discovered the result of this combination!";
        mixerMessageEl.style.color = 'var(--font-color)'; // Standard text color for info message
        delayedResetMixerUI();
        return;
    }
    
    let foundMixId = null;
    if (!id3) { // Only for 2-color mixes
        for (const resultId in colorConfig) {
            const config = colorConfig[resultId];
            // Check only 2-component predefined mixes that are NOT yet unlocked
            if (config.components && config.components.length === 2) {
                const predefinedComponents = [...config.components].sort(); // Create a new sorted array for comparison
                if (arraysContainSameElements(predefinedComponents, sortedCurrentMixComponents)) {
                    foundMixId = resultId;
                    break;
                }
            }
        }
    }

    if (foundMixId) {
        gameState.colors[foundMixId].unlocked = true;
        const initialLevel = getInitialColorLevel();
        if (gameState.colors[foundMixId].level < initialLevel) {
            gameState.colors[foundMixId].level = initialLevel;
        }

        // Add the completed mix array to our tracking array
        if (!gameState.completedMixes) gameState.completedMixes = [];
        if (!gameState.completedMixes.some(existingMix => arraysContainSameElements(existingMix, sortedCurrentMixComponents))) {
            gameState.completedMixes.push(sortedCurrentMixComponents);
        }
        
        // Check for shiny
        let isShiny = gameState.rebirthUpgrades.maxCyan && Math.random() < 0.05;
        // Add Transparent White shiny chance
        if (gameState.transparencyUpgrades.transparentWhite && Math.random() < 0.025) {
            isShiny = true;
        }
        if (isShiny) {
            gameState.colors[foundMixId].shiny = true;
        }
        
        // Grant XP for discovering a new predefined mix (only on first time)
        if (gameState.transparencyUpgrades.transparentRed) {
            const xpGained = Math.floor(Math.random() * 3) + 1; // 1 to 3 xp
            addXP(xpGained);
        }
        
        const shinyText = gameState.colors[foundMixId].shiny ? ' (Shiny!)' : '';
        mixerMessageEl.textContent = `Success! You discovered ${colorConfig[foundMixId].name}!${shinyText}`;

        // INDEX: record discovery for predefined color
        recordColorIndexDiscovery(colorConfig[foundMixId].name, colorConfig[foundMixId].css, getProduction(foundMixId), colorConfig[foundMixId].rarity);
        mixerMessageEl.style.color = 'var(--rarity-uncommon)';
        playDiscoverySound();
        launchConfetti();

        delayedResetMixerUI(); // Use delayed reset here
        gameState.hasMixedOnce = true; // Mark that a mix has occurred
        scrollToBottomOnNextColorsOpen = true; // Scroll to bottom next time Colors tab is opened

        // Tutorial progression: mixing completed
        if (gameState.tutorialActive && gameState.tutorialStage === 4) {
            onTutorialMixCompleted();
        }
        // updateUI() is called by main loop
        return;
    } else {
        // If 2 colors are selected and no predefined mix is found, or if 3 colors are selected, generate a new color
        console.log(`Calling generateAIColor from 2-color/3-color path with: id1=${id1}, id2=${id2}, id3=${id3}`);
        // Lock the currently used mixer slots so they can't be modified while generation is in progress
        mixerSlots.forEach(slot => {
            const sid = slot.dataset.colorId;
            if (sid && (sid === id1 || sid === id2 || (id3 && sid === id3))) {
                slot.dataset.locked = "true";
            }
        });
        generateAIColor(id1, id2, id3); 
    }
}

// --- UI & RENDERING --- //
function updateUI() {
    const totalCPS = calculateTotalCPS();
    // Format Chroma total based on its value
    chromaTotalEl.textContent = formatNumber(gameState.chroma);
    chromaPerSecondEl.textContent = `${formatNumber(totalCPS)} C/s`;

    for (const id in colorConfig) {
        const state = gameState.colors[id];
        // Ensure card exists if unlocked, remove if locked (e.g. after reset)
        let card = document.getElementById(`color-card-${id}`);
        if (state && state.unlocked) { 
            updateColorCard(id, colorConfig[id], state, totalCPS, card);
        } else if (card) {
            card.remove();
        }
    }
    
    // Update draggable colors for mixer
    updateDraggableColors();

    // Update Rebirth UI
    updateRebirthUI();
    // Update Rainbow UI
    updateRainbowUI();
    // Update Transparency UI
    updateTransparencyUI();
    // Update Level System UI
    updateLevelSystemUI();
    updateRandomColorButton(); 

    // Update mixer hint visibility
    const mixerDragTipEl = document.getElementById('mixer-drag-tip');
    if (mixerDragTipEl) {
        mixerDragTipEl.style.display = gameState.hasMixedOnce ? 'none' : 'block';
    }

    // NEW: Update scroll button visibility
    toggleScrollButtonsVisibility();
}

function updateDraggableColors() {
    const mixerUnlockLevel = getMixerUnlockLevel();
    let availableColors = [];
    for (const id in colorConfig) {
        const state = gameState.colors[id];
        if (state && state.unlocked && state.level >= mixerUnlockLevel) {
            availableColors.push({ id, ...colorConfig[id], state });
        }
    }

    // NEW: Filter out already mixed colors if the setting is on
    if (settings.hideMixedColors) {
        const colorsInMixer = mixerSlots
            .map((s, i) => i === 0 ? null : s.dataset.colorId)
            .filter(Boolean);
        
        if (colorsInMixer.length > 0) {
            const completedMixes = gameState.completedMixes || [];
            availableColors = availableColors.filter(colorToTest => {
                const colorIdToFilter = colorToTest.id;
                
                const isAlreadyMixed = colorsInMixer.some(mixerColorId => {
                    // Check if colorIdToFilter was part of any completed mix with mixerColorId
                    return completedMixes.some(completedComponentsArray => {
                        // Check if both mixerColorId AND colorIdToFilter are present in the completed mix array
                        // And if the completed mix array has the same number of elements as colorsInMixer + 1
                        const potentialMix = [...colorsInMixer, colorIdToFilter].sort();
                        return arraysContainSameElements(completedComponentsArray, potentialMix);
                    });
                });
                return !isAlreadyMixed;
            });
        }
    }

    const sortBy = mixerSortEl.value;
    
    // Rarity order for sorting
    const rarityOrder = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Divine"];
    
    availableColors.sort((a, b) => {
        switch (sortBy) {
            case 'default_rev': {
                const allColorIds = Object.keys(colorConfig);
                return allColorIds.indexOf(b.id) - allColorIds.indexOf(a.id);
            }
            case 'name_asc':
                return a.name.localeCompare(b.name);
            case 'name_desc':
                return b.name.localeCompare(a.name);
            case 'production_asc':
                return getProduction(a.id) - getProduction(b.id);
            case 'production_desc':
                return getProduction(b.id) - getProduction(a.id);
            case 'rarity':
                const rarityA = rarityOrder.indexOf(a.rarity) !== -1 ? rarityOrder.indexOf(a.rarity) : rarityOrder.length;
                const rarityB = rarityOrder.indexOf(b.rarity) !== -1 ? rarityOrder.indexOf(b.rarity) : rarityOrder.length;
                if (rarityA !== rarityB) {
                    return rarityB - rarityA; 
                }
                // As a secondary sort for rarity, use production
                return getProduction(b.id) - getProduction(a.id);
            case 'rainbow':
                // Custom sort: red, orange, yellow, green, cyan, blue, purple, then by brightness
                const hueA = getHue(a.css);
                const hueB = getHue(b.css);
                const isColorA = a.id !== 'white' && a.id !== 'black';
                const isColorB = b.id !== 'white' && b.id !== 'black';
                
                if (isColorA && !isColorB) return -1; // Colors come before black/white
                if (!isColorA && isColorB) return 1;

                if (isColorA && isColorB) {
                    return hueA - hueB;
                }
                
                // Both are black/white or other non-colors
                if (a.id === 'white' && b.id === 'black') return -1;
                if (a.id === 'black' && b.id === 'white') return 1;

                // Fallback for other non-colors (e.g. grey) - sort by brightness
                return isLight(b.css) - isLight(a.css);
            case 'similar': {
                if (!similarSortReferenceHex) {
                    // No reference chosen yet; keep current order
                    return 0;
                }
                const refRgb = hexToRgbArraySafe(similarSortReferenceHex);
                const aRgb = hexToRgbArraySafe(a.css);
                const bRgb = hexToRgbArraySafe(b.css);
                const distA = colorDistanceSq(aRgb, refRgb);
                const distB = colorDistanceSq(bRgb, refRgb);
                return distA - distB;
            }
            case 'default':
            default:
                // default sort can be the order in colorConfig
                const allColorIds = Object.keys(colorConfig);
                return allColorIds.indexOf(a.id) - allColorIds.indexOf(b.id);
        }
    });

    // Update DOM
    draggableColorsContainerEl.innerHTML = '';
    availableColors.forEach(colorData => {
        const draggable = createDraggableColor(colorData.id, colorData);
        draggableColorsContainerEl.appendChild(draggable);
    });
}

function updateColorCard(id, config, state, totalCPS, card) {
    if (!card) {
        card = createColorCard(id, config);
        colorListEl.appendChild(card);
    }
    
    const cost = getUpgradeCost(id);
    const production = getProduction(id);
    const maxLevel = getMaxLevel();
    const isMaxLevel = id === 'rainbow' ? true : state.level >= maxLevel;

    // Apply shiny styling
    if (state.shiny) {
        card.style.border = '3px solid #FFD700';
        card.style.boxShadow = '0 0 10px rgba(255, 215, 0, 0.5)';
    }

    card.querySelector('.color-level').textContent = `Level: ${state.level}${isMaxLevel ? ' (MAX)' : ''}${state.shiny ? ' ' : ''}`;
    
    // NEW: Special handling for Rainbow color's production display
    if (id === 'rainbow') {
        const rainbowProduction = totalCPS * 0.25;
        card.querySelector('.color-production').textContent = `Production: ${formatNumber(rainbowProduction)} C/s (25% of total C/s)`;
    } else {
        // Format production and percentage. Percentage should NOT use scientific notation.
        card.querySelector('.color-production').textContent = `Production: ${formatNumber(production)} C/s (${formatNumber(totalCPS > 0 ? (production/totalCPS*100) : 0, true)}%)`;
    }
    
    // Display HEX or RGB based on settings
    const colorCodeEl = card.querySelector('.color-hex');
    if(settings.showRgb) {
        const [r, g, b] = hexToRgbArray(config.css);
        colorCodeEl.textContent = `${r}, ${g}, ${b}`;
    } else {
        colorCodeEl.textContent = config.css.toUpperCase();
    }

    // Set text color on card header based on background color brightness
    const colorNameEl = card.querySelector('.color-name');
    if (isLight(config.css)) {
        colorNameEl.style.color = '#000';
    } else {
        colorNameEl.style.color = '#fff';
    }
    // Specific rarity name colors
    if (config.rarity === 'Mythic') {
        colorNameEl.style.color = 'var(--rarity-mythic)';
    } else if (config.rarity === 'Divine') {
        colorNameEl.style.color = 'var(--rarity-divine)';
    }

    const upgradeBtn = card.querySelector('.upgrade-button');
    
    // Apply special styling based on rarity
    upgradeBtn.style.backgroundColor = ''; // Reset first
    upgradeBtn.style.color = '';
    upgradeBtn.style.fontWeight = '';
    
    if (config.rarity === 'Legendary') {
        upgradeBtn.style.backgroundColor = '#FFD700';
        upgradeBtn.style.color = '#000';
        upgradeBtn.style.fontWeight = 'bold';
    } else if (config.rarity === 'Mythic') {
        upgradeBtn.style.backgroundColor = '#8B0000'; // Dark Red
    } else if (config.rarity === 'Divine') {
        upgradeBtn.style.backgroundColor = '#FFA500'; // Orange
        // Change button color at max level for Divine
        if (isMaxLevel) {
            upgradeBtn.style.backgroundColor = '#f17e34'; // Orange
        }
    }
    
    if (!isMaxLevel) {
        upgradeBtn.disabled = gameState.chroma < cost;
        upgradeBtn.textContent = `Upgrade (Cost: ${formatNumber(cost)})`;
        upgradeBtn.innerHTML = `Upgrade (Cost: ${formatNumber(cost)})`; // Ensure innerHTML is also set to clear rainbow span
    }
    else {
        upgradeBtn.disabled = true;
        if (id === 'rainbow') { // Special case for the Rainbow color itself
            upgradeBtn.textContent = 'Max Level';
        } else if (config.rarity === 'Divine') {
            upgradeBtn.innerHTML = `<span class="rainbow-text">Max Level</span>`;
        } else {
            upgradeBtn.textContent = 'Max Level';
        }
    }
}

// A map to keep track of timeouts for component displays
const componentDisplayTimeouts = new Map();

function createColorCard(id, config) {
    const card = document.createElement('div');
    card.id = `color-card-${id}`;
    card.className = 'color-card';
    card.style.borderColor = config.css;
    card.setAttribute('data-rarity', config.rarity.toLowerCase());

    // Specific background for Divine rarity
    if (config.rarity === 'Divine') {
        card.style.backgroundColor = '#D2691E'; // Darker Orange (Chocolate)
    }

    card.innerHTML = `
        <div class="color-components-display"></div>
        <div class="color-header">
            <span class="color-name" data-color-id="${id}" style="color: ${isLight(config.css) ? '#000' : '#fff'};">${config.name}</span>
            <span class="color-rarity" style="background-color: var(--rarity-${config.rarity.toLowerCase()})">${config.rarity}</span>
        </div>
        <div class="color-stats">
            <p class="color-level"></p>
            <p class="color-production"></p>
            <p class="color-hex"></p>
        </div>
        <button class="upgrade-button" data-color-id="${id}"></button>
    `;

    const upgradeBtn = card.querySelector('.upgrade-button');
    upgradeBtn.onclick = () => upgradeColor(id);
    
    // Add tooltip events
    upgradeBtn.addEventListener('mouseover', (e) => showProductionTooltip(e, id));
    upgradeBtn.addEventListener('mousemove', (e) => {
        if (tooltipEl.style.display === 'block') {
            tooltipEl.style.left = `${e.pageX + 15}px`;
            tooltipEl.style.top = `${e.pageY + 15}px`;
        }
    });
    upgradeBtn.addEventListener('mouseout', hideProductionTooltip);
    
    card.querySelector('.color-name').onclick = (event) => {
        const clickedColorId = event.target.dataset.colorId;
        const clickedColorConfig = colorConfig[clickedColorId];
        const componentsDisplayEl = card.querySelector('.color-components-display');

        // Hide all other visible component displays
        document.querySelectorAll('.color-components-display.visible').forEach(el => {
            if (el !== componentsDisplayEl) {
                el.classList.remove('visible');
                // Clear any pending hide timeout for other elements
                if (componentDisplayTimeouts.has(el)) {
                    clearTimeout(componentDisplayTimeouts.get(el));
                    componentDisplayTimeouts.delete(el); 
                }
            }
        });

        // Toggle visibility for the clicked card's display
        if (componentsDisplayEl.classList.contains('visible')) {
            // If already visible, hide it
            componentsDisplayEl.classList.remove('visible');
            if (componentDisplayTimeouts.has(componentsDisplayEl)) {
                clearTimeout(componentDisplayTimeouts.get(componentsDisplayEl));
                componentDisplayTimeouts.delete(componentsDisplayEl);
            }
        } else {
            // If hidden, show it
            let componentsText = '';
            if (clickedColorConfig && clickedColorConfig.components && clickedColorConfig.components.length === 2) {
                const parent1Name = colorConfig[clickedColorConfig.components[0]]?.name || 'Unknown';
                const parent2Name = colorConfig[clickedColorConfig.components[1]]?.name || 'Unknown';
                componentsText = `Made from: ${parent1Name} + ${parent2Name}`;
            } else if (clickedColorConfig && clickedColorConfig.components && clickedColorConfig.components.length === 3) {
                const parent1Name = colorConfig[clickedColorConfig.components[0]]?.name || 'Unknown';
                const parent2Name = colorConfig[clickedColorConfig.components[1]]?.name || 'Unknown';
                const parent3Name = colorConfig[clickedColorConfig.components[2]]?.name || 'Unknown';
                componentsText = `Made from: ${parent1Name} + ${parent2Name} + ${parent3Name}`;
            } else if (['red', 'green', 'blue'].includes(clickedColorId)) {
                componentsText = `Primary color`;
            } else {
                componentsText = `Components: Unknown`;
            }
            componentsDisplayEl.textContent = componentsText;
            componentsDisplayEl.classList.add('visible');

            // Set a timeout to hide it after 1 second
            const timeoutId = setTimeout(() => {
                componentsDisplayEl.classList.remove('visible');
                componentDisplayTimeouts.delete(componentsDisplayEl);
            }, 1000); 
            componentDisplayTimeouts.set(componentsDisplayEl, timeoutId);
        }
    };

    return card;
}

function createDraggableColor(id, config) {
    const el = document.createElement('div');
    el.className = 'draggable-color';
    el.textContent = config.name;
    el.style.backgroundColor = config.css;
    el.style.color = isLight(config.css) ? '#000' : '#fff';
    el.style.borderColor = isLight(config.css) ? '#ccc' : config.css;
    el.dataset.colorId = id;
    
    // Explicitly set draggable property based on settings
    el.draggable = !settings.useAlternativeMix;

    // Drag & Drop handlers
    el.ondragstart = (e) => {
        // Disable drag if alternative mix is on or draggable is false
        if (settings.useAlternativeMix) {
            e.preventDefault();
            return;
        }

        // Ensure dataTransfer exists before using it
        if (e.dataTransfer) {
            // Firefox requires data to be set for drag to work
            e.dataTransfer.setData('text/plain', id);
            e.dataTransfer.effectAllowed = 'move';
        } else {
            // If dataTransfer is unexpectedly missing, prevent default to stop potential errors
            e.preventDefault();
            console.warn("dataTransfer object missing in ondragstart event.", e);
            return;
        }
        
        e.target.style.opacity = '0.5';
    };
    el.ondragend = (e) => {
        e.target.style.opacity = '1';
    };

    // Click to select handler
    el.onclick = () => {
        if (settings.useAlternativeMix) {
            handleAlternativeMixClick(el);
        } else {
            handleDraggableColorClick(el);
        }
    };
    
    return el;
}

// --- NEW: Tooltip Functions ---
function showProductionTooltip(e, colorId) {
    const color = gameState.colors[colorId];
    if (!color || color.level >= getMaxLevel()) {
        return; // Don't show for max level colors
    }

    const currentProduction = getProduction(colorId);

    // Create a temporary state to calculate next level's production without altering the real state
    const nextLevelState = { ...color, level: color.level + 1 };
    
    // We need to temporarily "fake" the color's level to use getProduction
    gameState.colors[colorId].level++;
    const nextProduction = getProduction(colorId);
    gameState.colors[colorId].level--; // Revert immediately

    const productionIncrease = nextProduction - currentProduction;

    if (productionIncrease > 0) {
        tooltipEl.className = 'tooltip'; // Reset class
        tooltipEl.innerHTML = `+${formatNumber(productionIncrease)} C/s`;
        tooltipEl.style.display = 'block';
        tooltipEl.style.left = `${e.pageX + 15}px`;
        tooltipEl.style.top = `${e.pageY + 15}px`;
    }
}

function hideProductionTooltip() {
    tooltipEl.style.display = 'none';
}
// --- END: Tooltip Functions ---

function handleAlternativeMixClick(clickedElement) {
    const colorId = clickedElement.dataset.colorId;
    const colorName = colorConfig[colorId].name;

    // Check if a modal is already open
    if (document.querySelector('.mobile-color-picker')) {
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'mobile-color-picker'; 
    const modalContent = document.createElement('div');
    modalContent.className = 'mobile-color-picker-content';
    modalContent.innerHTML = `<h3>Place '${colorName}' in...</h3>`;
    
    const maxSlots = gameState.rebirthUpgrades.maxWhite ? 3 : 2;
    for (let i = 0; i < maxSlots; i++) {
        const slot = mixerSlots[i];
        const slotButton = document.createElement('button');
        slotButton.textContent = `Slot ${i + 1}`;
        slotButton.className = 'mobile-color-option'; 
        
        const usageCount = mixerSlots.filter(s => s.dataset.colorId === colorId && s !== slot).length;
        let canUse = true;
        if (gameState.rebirthUpgrades.maxWhite && usageCount >= 2) {
            canUse = false;
        } else if (!gameState.rebirthUpgrades.maxWhite && usageCount >= 1) {
            canUse = false;
        }
        
        slotButton.disabled = !canUse;

        slotButton.onclick = () => {
            addColorToMixerSlot(colorId, slot, i);
            document.body.removeChild(modal);
        };
        modalContent.appendChild(slotButton);
    }
    
    const cancelButton = document.createElement('button');
    cancelButton.textContent = 'Cancel';
    cancelButton.className = 'mobile-picker-cancel'; 
    cancelButton.onclick = () => document.body.removeChild(modal);
    modalContent.appendChild(cancelButton);

    modal.appendChild(modalContent);
    modal.onclick = (e) => {
        if (e.target === modal) {
            document.body.removeChild(modal);
        }
    };
    document.body.appendChild(modal);
}

function handleDraggableColorClick(clickedElement) {
    const isAlreadySelected = clickedElement.classList.contains('selected-for-mix');

    // Deselect all other colors
    document.querySelectorAll('.draggable-color.selected-for-mix').forEach(el => {
        el.classList.remove('selected-for-mix');
    });

    // If it wasn't already selected, select it now.
    // If it was selected, the previous step deselected it, so we're done.
    if (!isAlreadySelected) {
        clickedElement.classList.add('selected-for-mix');
    }
}

function handleMixerSlotClick(slot, slotIndex) {
    const selectedColorEl = document.querySelector('.draggable-color.selected-for-mix');

    // If a mix is generating and this slot is locked, don't allow changes
    if (aiGeneratingColor && slot.dataset.locked === "true") {
        showNotification("This mix is already generating. Wait for it to finish before changing these slots.");
        return;
    }

    if (selectedColorEl) {
        const colorId = selectedColorEl.dataset.colorId;
        addColorToMixerSlot(colorId, slot, slotIndex);
        // Deselect the color after placing it in a slot
        selectedColorEl.classList.remove('selected-for-mix');
    } else {
        // If no color is selected, clicking a filled slot clears it.
        if (slot.dataset.colorId) {
            delete slot.dataset.colorId;
            const numSlots = gameState.rebirthUpgrades.maxWhite ? 3 : 2;
            slot.textContent = `Drop Color ${slotIndex + 1}`;
            slot.style.backgroundColor = '';
            slot.style.color = '';
            checkMixerState();
            updateDraggableColors();
        }
    }
}

function setupDragAndDrop() {
    mixerSlots.forEach((slot, index) => {
        // Mouse/Desktop drag and drop
        slot.ondragover = (e) => {
            e.preventDefault();
            // Disable drop if alternative mix is on
            if (settings.useAlternativeMix) {
                e.dataTransfer.dropEffect = 'none';
                return;
            }
            slot.classList.add('drag-over');
        };
        slot.ondragleave = () => {
            slot.classList.remove('drag-over');
        };
        slot.ondrop = (e) => {
            e.preventDefault();
            slot.classList.remove('drag-over');
             // Disable drop if alternative mix is on
            if (settings.useAlternativeMix) return;
            // Prevent dropping into a locked slot while a color is being generated
            if (aiGeneratingColor && slot.dataset.locked === "true") {
                showNotification("This mix is already generating. Wait for it to finish before changing these slots.");
                return;
            }

            const id = e.dataTransfer.getData('text/plain');
            if (id) { 
                addColorToMixerSlot(id, slot, index);
            }
        };

        // --- NEW: Click handler for mixer slots ---
        slot.onclick = () => {
            // Only use the "select then place" logic if alternative mixing is OFF
            if (!settings.useAlternativeMix) {
                handleMixerSlotClick(slot, index);
            } else {
                // With alternative mixing ON, clicking a slot opens the color picker
                showMobileColorPicker(slot, index);
            }
        };

        // Touch support for mobile (handled by handleTouchEnd, which now respects settings)
        slot.addEventListener('touchstart', handleTouchStart, { passive: false });
        slot.addEventListener('touchmove', handleTouchMove, { passive: false });
        slot.addEventListener('touchend', handleTouchEnd, { passive: false });
    });
}

// Touch handling variables
let touchStartX = 0;
let touchStartY = 0;
let draggedElement = null;
let draggedColorId = null;

function handleTouchStart(e) {
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
}

function handleTouchMove(e) {
    e.preventDefault(); 
}

function handleTouchEnd(e) {
    const touch = e.changedTouches[0];
    const endX = touch.clientX;
    const endY = touch.clientY;
    
    // Only handle tap, not drag (small movement threshold)
    const moveThreshold = 10;
    if (Math.abs(endX - touchStartX) < moveThreshold && Math.abs(endY - touchStartY) < moveThreshold) {
        const slot = e.currentTarget;
        const slotIndex = mixerSlots.indexOf(slot);
        
        // Use default click handler if alternative mix is not enabled
        if (!settings.useAlternativeMix) {
            handleMixerSlotClick(slot, slotIndex);
            return;
        }

        // This is a tap on a mixer slot
        showMobileColorPicker(slot, slotIndex);
    }
}

function showMobileColorPicker(slot, slotIndex) {
    // Check if a modal is already open
    if (document.querySelector('.mobile-color-picker')) {
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'mobile-color-picker';
    modal.innerHTML = `
        <div class="mobile-color-picker-content">
            <h3>Choose a color for slot ${slotIndex + 1}</h3>
            <div class="mobile-mixer-sort-container">
                <label for="mobile-mixer-sort">Sort by:</label>
                <select id="mobile-mixer-sort">
                    <option value="default">Default</option>
                    <option value="default_rev">Default (reversed)</option>
                    <option value="name_asc">Name (A-Z)</option>
                    <option value="name_desc">Name (Z-A)</option>
                    <option value="production_desc">Production (High-Low)</option>
                    <option value="production_asc">Production (Low-High)</option>
                    <option value="rarity">Rarity</option>
                    <option value="rainbow">Rainbow</option>
                    <option value="similar">Similar to…</option>
                </select>
            </div>
            <div class="mobile-color-grid"></div>
            <button id="mobile-picker-clear-slot" class="mobile-picker-cancel">Clear Slot</button>
            <button id="mobile-picker-main-cancel" class="mobile-picker-cancel">Cancel</button>
        </div>
    `;
    
    // Get references to elements inside the modal
    const colorGrid = modal.querySelector('.mobile-color-grid');
    const mobileMixerSortSelect = modal.querySelector('#mobile-mixer-sort');

    // NEW: Set the sort dropdown value from settings
    mobileMixerSortSelect.value = settings.mobileMixerSort;

    // Helper function to render the color grid inside the modal based on sort order
    const renderMobileColorGrid = (currentSortBy) => {
        colorGrid.innerHTML = ''; // Clear previous buttons

        const mixerUnlockLevel = getMixerUnlockLevel();
        let availableColors = [];
        for (const id in colorConfig) {
            const state = gameState.colors[id];
            if (state && state.unlocked && state.level >= mixerUnlockLevel) {
                availableColors.push({ id, ...colorConfig[id], state });
            }
        }

        // NEW: Filter out already mixed colors if the setting is on
        if (settings.hideMixedColors) {
            // Get colors from OTHER mixer slots
            const colorsInMixer = mixerSlots
                .map((s, i) => i === slotIndex ? null : s.dataset.colorId)
                .filter(Boolean);
            
            if (colorsInMixer.length > 0) {
                const completedMixes = gameState.completedMixes || [];
                availableColors = availableColors.filter(colorToTest => {
                    const colorIdToFilter = colorToTest.id;
                    
                    const isAlreadyMixed = colorsInMixer.some(mixerColorId => {
                        // Check if colorIdToFilter was part of any completed mix with mixerColorId
                        return completedMixes.some(completedComponentsArray => {
                            // Check if both mixerColorId AND colorIdToFilter are present in the completed mix array
                            // And if the completed mix array has the same number of elements as colorsInMixer + 1
                            const potentialMix = [...colorsInMixer, colorIdToFilter].sort();
                            return arraysContainSameElements(completedComponentsArray, potentialMix);
                        });
                    });
                    return !isAlreadyMixed;
                });
            }
        }

        // Rarity order for sorting (same as main mixer sort)
        const rarityOrder = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Divine"];

        availableColors.sort((a, b) => {
            switch (currentSortBy) {
                case 'default_rev': {
                    const allColorIds = Object.keys(colorConfig);
                    return allColorIds.indexOf(b.id) - allColorIds.indexOf(a.id);
                }
                case 'name_asc':
                    return a.name.localeCompare(b.name);
                case 'name_desc':
                    return b.name.localeCompare(a.name);
                case 'production_asc':
                    return getProduction(a.id) - getProduction(b.id);
                case 'production_desc':
                    return getProduction(b.id) - getProduction(a.id);
                case 'rarity':
                    const rarityA = rarityOrder.indexOf(a.rarity) !== -1 ? rarityOrder.indexOf(a.rarity) : rarityOrder.length;
                    const rarityB = rarityOrder.indexOf(b.rarity) !== -1 ? rarityOrder.indexOf(b.rarity) : rarityOrder.length;
                    if (rarityA !== rarityB) {
                        return rarityB - rarityA;
                    }
                    // As a secondary sort for rarity, use production
                    return getProduction(b.id) - getProduction(a.id);
                case 'rainbow':
                    // Custom sort: red, orange, yellow, green, cyan, blue, purple, then by brightness
                    const hueA = getHue(a.css);
                    const hueB = getHue(b.css);
                    const isColorA = a.id !== 'white' && a.id !== 'black';
                    const isColorB = b.id !== 'white' && b.id !== 'black';
                    
                    if (isColorA && !isColorB) return -1; // Colors come before black/white
                    if (!isColorA && isColorB) return 1;

                    if (isColorA && isColorB) {
                        return hueA - hueB;
                    }
                    
                    // Both are black/white or other non-colors
                    if (a.id === 'white' && b.id === 'black') return -1;
                    if (a.id === 'black' && b.id === 'white') return 1;

                    // Fallback for other non-colors (e.g. grey) - sort by brightness
                    return isLight(b.css) - isLight(a.css);
                case 'similar': {
                    if (!similarSortReferenceHex) {
                        return 0;
                    }
                    const refRgb = hexToRgbArraySafe(similarSortReferenceHex);
                    const aRgb = hexToRgbArraySafe(a.css);
                    const bRgb = hexToRgbArraySafe(b.css);
                    const distA = colorDistanceSq(aRgb, refRgb);
                    const distB = colorDistanceSq(bRgb, refRgb);
                    return distA - distB;
                }
                case 'default':
                default:
                    // default sort can be the order in colorConfig
                    const allColorIds = Object.keys(colorConfig);
                    return allColorIds.indexOf(a.id) - allColorIds.indexOf(b.id);
            }
        });

        availableColors.forEach(colorData => {
            const id = colorData.id;
            const config = colorConfig[id];
            
            // Count usage to prevent triple usage
            const usageCount = mixerSlots.filter(s => s.dataset.colorId === id && s !== slot).length;
            
            // Check if color can be used
            let canUse = true;
            if (gameState.rebirthUpgrades.maxWhite && usageCount >= 2) {
                canUse = false;
            } else if (!gameState.rebirthUpgrades.maxWhite && usageCount >= 1) {
                canUse = false;
            }
            
            const colorButton = document.createElement('button');
            colorButton.className = 'mobile-color-option';
            colorButton.textContent = config.name;
            colorButton.style.backgroundColor = config.css;
            colorButton.style.color = isLight(config.css) ? '#000' : '#fff';
            colorButton.disabled = !canUse;
            
            if (canUse) {
                colorButton.onclick = () => {
                    addColorToMixerSlot(id, slot, slotIndex);
                    document.body.removeChild(modal);
                };
            }
            
            colorGrid.appendChild(colorButton);
        });
    };

    // Initial render of the color grid
    renderMobileColorGrid(mobileMixerSortSelect.value);

    // Event listener for sort change
    mobileMixerSortSelect.onchange = (e) => {
        const value = e.target.value;
        settings.mobileMixerSort = value; // NEW: Save the selected sort
        gameState.settings.mobileMixerSort = value; // Also save to game state for persistence

        if (value === 'similar') {
            openSimilarColorModal(() => {
                renderMobileColorGrid('similar');
            });
        } else {
            renderMobileColorGrid(value);
        }
    };
    
    // Clear Slot button
    const clearSlotButton = modal.querySelector('#mobile-picker-clear-slot');
    clearSlotButton.onclick = () => {
        if (aiGeneratingColor && slot.dataset.locked === "true") {
            showNotification("This mix is already generating. Wait for it to finish before clearing these slots.");
            return;
        }
        delete slot.dataset.colorId;
        slot.textContent = `Drop Color ${slotIndex + 1}`;
        slot.style.backgroundColor = '';
        slot.style.color = '';
        checkMixerState();
        updateDraggableColors();
        document.body.removeChild(modal);
    };

    // Cancel button
    const mainCancelButton = modal.querySelector('#mobile-picker-main-cancel');
    mainCancelButton.onclick = () => {
        document.body.removeChild(modal);
    };
    
    // Close on background click
    modal.onclick = (e) => {
        if (e.target === modal) {
            document.body.removeChild(modal);
        }
    };
    
    document.body.appendChild(modal);
}

function addColorToMixerSlot(id, slot, slotIndex) {
    const config = colorConfig[id];

    // Prevent modifying slots that are locked for an in-progress mix
    if (aiGeneratingColor && slot.dataset.locked === "true") {
        showNotification("This mix is already generating. Wait for it to finish before changing these slots.");
        return;
    }
    
    // Count how many times this color is already used in other slots
    // Exclude the current slot from the count if it already contains this color
    const usageCount = mixerSlots.filter(s => s.dataset.colorId === id && s !== slot).length;
    
    // For 3-color mixing: allow double but not triple
    if (gameState.rebirthUpgrades.maxWhite && usageCount >= 2) {
        showNotification("Cannot use the same color three times.");
        return;
    }
    // For 2-color mixing: don't allow same color twice
    else if (!gameState.rebirthUpgrades.maxWhite && usageCount >= 1) {
        showNotification("Cannot mix a color with itself.");
        return;
    }

    slot.dataset.colorId = id;
    slot.textContent = config.name;
    slot.style.backgroundColor = config.css;
    slot.style.color = isLight(config.css) ? '#000' : '#fff';
    
    checkMixerState();
    updateDraggableColors();
}

function checkMixerState() {
    const numFilledSlots = mixerSlots.filter(slot => slot.dataset.colorId).length;
    if (gameState.rebirthUpgrades.maxWhite) {
        // If maxWhite is enabled, enable button if 2 or 3 colors are in slots
        mixButton.disabled = numFilledSlots < 2 || aiGeneratingColor;
    } else {
        // Otherwise, exactly two colors must be in slots
        mixButton.disabled = numFilledSlots !== 2 || aiGeneratingColor;
    }

    // Tutorial progression: when two slots are filled in Mixer
    if (gameState.tutorialActive && gameState.tutorialStage === 3 && numFilledSlots >= 2) {
        setTutorialStage(4);
    }
}

// --- REBIRTH UI & LOGIC --- //
function getRebirthThreshold() {
    return gameState.rebirthUpgrades.maxBrightBlue ? 900_000 : REBIRTH_CHROMA_REQ;
}

function getRebirthPointsFor(chroma) {
    const threshold = getRebirthThreshold();
    if (chroma < threshold) return 0;
    let basePoints = Math.pow(chroma / threshold, 0.2);
    
    // Apply Max Yellow bonus
    if (gameState.rebirthUpgrades.maxYellow) {
        basePoints *= 1.5;
    }
    // Apply Max Bright Blue bonus
    if (gameState.rebirthUpgrades.maxBrightBlue) {
        basePoints *= 1.2;
    }
    // Apply Max Black bonus
    if (gameState.rebirthUpgrades.maxBlack) {
        basePoints *= 3;
    }
     // Apply Max Crimson bonus
    if (gameState.rebirthUpgrades.maxCrimson) {
        basePoints *= 3;
    }
    // Apply Max Pink bonus
    if (gameState.rebirthUpgrades.maxPink) {
        basePoints *= 10;
    }
    // Apply Brown Rainbow bonus
    if (gameState.rainbowUpgrades.brown) {
        basePoints *= 3;
    }
    // Apply Pink Rainbow bonus
    if (gameState.rainbowUpgrades.pink) {
        basePoints *= 2;
    }
    // Apply Transparent Green bonus
    if (gameState.transparencyUpgrades.transparentGreen) {
        basePoints *= 2.5;
    }
    
    return basePoints;
}

function updateRebirthUI() {
    const threshold = getRebirthThreshold();
    const canRebirth = gameState.chroma >= threshold;
    if (canRebirth) {
        const rpGain = getRebirthPointsFor(gameState.chroma);
        rebirthButtonEl.disabled = false;
        rebirthButtonEl.textContent = `+${formatNumber(rpGain)} Rebirth Points`;
        rebirthRequirementEl.style.display = 'none';
    } else {
        rebirthButtonEl.disabled = true;
        rebirthButtonEl.textContent = 'Rebirth';
        rebirthRequirementEl.style.display = 'block';
        rebirthRequirementEl.textContent = `You need ${formatNumber(threshold)} Chroma to Rebirth.`
    }

    // Show Rebirth stats and upgrades area when player has rebirthed at least once
    if (gameState.timesRebirthed > 0) {
        rebirthPointsTotalEl.textContent = formatNumber(gameState.rebirthPoints);
        updateRebirthUpgradesList();
    }

    // The order of tabs is now handled directly in index.html, no need to reorder dynamically here.
    // The Rainbow tab visibility is handled by updateRainbowUI.
}

function updateRebirthUpgradesList() {
    // No longer clearing innerHTML. We create/update/hide cards individually.
    for (const id in rebirthUpgradesConfig) {
        const config = rebirthUpgradesConfig[id];
        let card = document.getElementById(`rebirth-upgrade-${id}`);

        // Determine if the card should be visible
        let shouldBeVisible = true;
        if (config.pinkTier && !gameState.rainbowUpgrades.pink) {
            shouldBeVisible = false;
        }
        if (config.requires) {
            const allRequirementsMet = config.requires.every(req => gameState.rebirthUpgrades[req]);
            if (!allRequirementsMet) {
                shouldBeVisible = false;
            }
        }

        // If card should not be visible, hide it if it exists and continue
        if (!shouldBeVisible) {
            if (card) {
                card.style.display = 'none';
            }
            continue;
        }

        // If card should be visible but doesn't exist, create it.
        if (!card) {
            card = document.createElement('div');
            card.id = `rebirth-upgrade-${id}`;
            card.className = 'rebirth-upgrade-card';
            card.innerHTML = `
                <h3>${config.name}</h3>
                <p>${config.description}</p>
                <button class="upgrade-button" data-upgrade-id="${id}"></button>
            `;
            card.querySelector('button').onclick = () => buyRebirthUpgrade(id);
            rebirthUpgradesListEl.appendChild(card);
        }
        
        // Ensure the card is visible (in case it was hidden before)
        card.style.display = 'flex';

        // Update the button state on the existing or new card
        const btn = card.querySelector('button');
        const isAutoPurchased = gameState.rainbowUpgrades.grey && (id === 'maxGreen' || id === 'maxBlue');

        if (gameState.rebirthUpgrades[id]) {
            btn.disabled = true;
            if (isAutoPurchased) {
                btn.classList.add('auto-purchased'); 
                btn.textContent = 'Auto-Purchased';
                btn.classList.remove('purchased'); // Remove 'purchased' to avoid style conflicts
            } else {
                btn.classList.add('purchased');
                btn.textContent = 'Purchased';
                btn.classList.remove('auto-purchased'); // Remove 'auto-purchased' if not applicable
            }
        } else {
            btn.textContent = `Buy (${formatNumber(config.cost)} RP)`;
            btn.disabled = gameState.rebirthPoints < config.cost;
            btn.classList.remove('purchased', 'auto-purchased');
        }
    }
}

function buyRebirthUpgrade(id) {
    const config = rebirthUpgradesConfig[id];
    if (gameState.rebirthPoints >= config.cost && !gameState.rebirthUpgrades[id]) {
        gameState.rebirthPoints -= config.cost;
        gameState.rebirthUpgrades[id] = true;
        playDiscoverySound();
        showNotification(`Purchased '${config.name}'!`);
        // If Max White is purchased, update mixer slots display
        if (id === 'maxWhite') {
            resetMixerUI(); 
            checkMixerState();
        }
        if (id === 'maxPink') {
            gameState.hasUnlockedTransparency = true; // NEW: Set permanent unlock flag
            updateTransparencyUI();
        }
        updateRandomColorButton(); 
    }
}

function performRebirth() {
    const threshold = getRebirthThreshold();
    if (gameState.chroma < threshold) return;

    const rpGain = getRebirthPointsFor(gameState.chroma);
    gameState.rebirthPoints += rpGain;
    gameState.timesRebirthed++;

    showNotification(`Rebirth complete! You gained +${formatNumber(rpGain)} Rebirth Points.`);
    
    // Reset progress but keep rebirth stats
    resetForRebirth();

    // After reset, clear the UI, then update it
    colorListEl.innerHTML = '';
    resetMixerUI(); 
    gameState.hasMixedOnce = true; // Mark as mixed on first rebirth
    updateUI();
}

function resetForRebirth() {
    // Keep rebirth-related progress
    const preservedState = {
        rebirthPoints: gameState.rebirthPoints,
        timesRebirthed: gameState.timesRebirthed,
        rebirthUpgrades: gameState.rebirthUpgrades,
        rainbowPoints: gameState.rainbowPoints,
        timesRainbowed: gameState.timesRainbowed,
        rainbowUpgrades: gameState.rainbowUpgrades,
        transparencyPoints: gameState.transparencyPoints,
        timesTransformed: gameState.timesTransformed,
        hasUnlockedTransparency: gameState.hasUnlockedTransparency, // Preserve flag for Transparency tab persistence
        transparencyUpgrades: gameState.transparencyUpgrades,
        level: gameState.level,
        xp: gameState.xp,
        hasMixedOnce: gameState.hasMixedOnce, // Preserve this state
        randomColorCooldown: gameState.randomColorCooldown, // Preserve cooldown
        favoriteColorName: gameState.favoriteColorName,
        favoriteColorHex: gameState.favoriteColorHex,
        favoriteColorChosen: gameState.favoriteColorChosen,
        favoriteRewardClaimed: gameState.favoriteRewardClaimed
    };
    
    // Reset everything else
    colorConfig = getDefaultColorConfig();
    gameState = getDefaultGameState();

    // Restore preserved progress
    Object.assign(gameState, preservedState);
    
    // Apply effects from Rainbow upgrades
    if (gameState.rainbowUpgrades.brown) {
        gameState.colors.black.unlocked = true;
        gameState.colors.black.level = 1;
        gameState.colors.red.level = 4;
        gameState.colors.green.level = 4;
        gameState.colors.blue.level = 4;
    }
    if (gameState.rainbowUpgrades.grey) {
        // These are rebirth upgrades that are granted automatically.
        gameState.rebirthUpgrades.maxGreen = true;
        gameState.rebirthUpgrades.maxBlue = true;
    }
    if (gameState.rainbowUpgrades.crimson) {
         ['yellow', 'purple', 'cyan'].forEach(cId => {
            if (gameState.colors[cId]) {
                gameState.colors[cId].unlocked = true;
                gameState.colors[cId].level = 4;
            }
        });
    }
    // Apply Max Brown start levels (overrides rainbow upgrades if higher)
    if (gameState.rebirthUpgrades.maxBrown) {
        ['red', 'green', 'blue'].forEach(cId => {
            if (gameState.colors[cId] && gameState.colors[cId].level < 8) {
                gameState.colors[cId].level = 8;
            }
        });
    }

    // Apply Max Bright auto-max effects after all level cap changes
    const maxLevel = getMaxLevel();
    if (gameState.rebirthUpgrades.maxBrightRed && gameState.colors.red) {
        gameState.colors.red.unlocked = true;
        gameState.colors.red.level = maxLevel;
    }
    if (gameState.rebirthUpgrades.maxBrightGreen && gameState.colors.green) {
        gameState.colors.green.unlocked = true;
        gameState.colors.green.level = maxLevel;
    }
    if (gameState.rebirthUpgrades.maxBrightBlue && gameState.colors.blue) {
        gameState.colors.blue.unlocked = true;
        gameState.colors.blue.level = maxLevel;
    }

    // Apply permanent transparency auto-purchases
    applyPermanentAutoPurchases();

    populateCompletedMixes(); // Call new function here

    // Reset cooldown
    gameState.randomColorCooldown = 0;
    aiGeneratingColor = false;
}

// --- RAINBOW UI & LOGIC --- //
const RAINBOW_RP_REQ = 350;

function getRainbowPointsFor(rebirthPoints) {
    if (rebirthPoints < RAINBOW_RP_REQ) return 0;
    // Slower scaling for rainbow points
    return Math.pow(rebirthPoints / RAINBOW_RP_REQ, 0.25);
}

function updateRainbowUI() {
    // Show tab if "Max Black" is purchased OR if player has rainbowed before
    const showRainbowTab = gameState.rebirthUpgrades.maxBlack || gameState.timesRainbowed > 0;

    if (showRainbowTab) {
        rainbowTabBtn.style.display = 'inline-block';
    } else {
        rainbowTabBtn.style.display = 'none';
        return; 
    }

    // Update prestige button
    const canRainbow = gameState.rebirthPoints >= RAINBOW_RP_REQ;
    if (canRainbow) {
        const rainbowGain = getRainbowPointsFor(gameState.rebirthPoints);
        rainbowButtonEl.disabled = false;
        rainbowButtonEl.textContent = `+${formatNumber(rainbowGain)} Rainbow Points`;
        rainbowRequirementEl.style.display = 'none';
    } else {
        rainbowButtonEl.disabled = true;
        rainbowButtonEl.textContent = 'Rainbow';
        rainbowRequirementEl.style.display = 'block';
        rainbowRequirementEl.textContent = `You need ${formatNumber(RAINBOW_RP_REQ)} Rebirth Points to perform a Rainbow.`;
    }

    // Show/hide upgrade section based on if player has rainbowed before
    if (gameState.timesRainbowed > 0) {
        rainbowUpgradesContainerEl.style.display = 'block';
        rainbowPointsTotalEl.textContent = formatNumber(gameState.rainbowPoints);
        updateRainbowUpgradesList();
    } else {
        rainbowUpgradesContainerEl.style.display = 'none';
    }
}

function updateRainbowUpgradesList() {
    // No longer clearing innerHTML. We create/update cards individually.
    for (const id in rainbowUpgradesConfig) {
        const config = rainbowUpgradesConfig[id];
        let card = document.getElementById(`rainbow-upgrade-${id}`);

        if (config.requires && !config.requires.every(req => gameState.rainbowUpgrades[req])) {
             if (card) card.style.display = 'none';
            continue;
        }
        
        if (!card) {
            card = document.createElement('div');
            card.id = `rainbow-upgrade-${id}`;
            card.className = 'rebirth-upgrade-card'; // Reuses styles
            card.innerHTML = `
                <h3>${config.name}</h3>
                <p>${config.description}</p>
                <button class="upgrade-button" data-upgrade-id="${id}"></button>
            `;
            card.querySelector('button').onclick = () => buyRainbowUpgrade(id);
            rainbowUpgradesListEl.appendChild(card);
        }
        
        card.style.display = 'flex';
        const btn = card.querySelector('button');

        if (gameState.rainbowUpgrades[id]) {
            btn.textContent = 'Purchased';
            btn.disabled = true;
            btn.classList.add('purchased');
        } else {
            btn.textContent = `Buy (${formatNumber(config.cost)} RP)`;
            btn.disabled = gameState.rainbowPoints < config.cost;
            btn.classList.remove('purchased');
        }
    }
}

function buyRainbowUpgrade(id) {
    const config = rainbowUpgradesConfig[id];
    if (gameState.rainbowPoints >= config.cost && !gameState.rainbowUpgrades[id]) {
        gameState.rainbowPoints -= config.cost;
        gameState.rainbowUpgrades[id] = true;
        playDiscoverySound();
        showNotification(`Purchased Rainbow Upgrade: '${config.name}'!`);
        if (id === 'pink') {
            updateRebirthUpgradesList();
        }

        // If the purchased upgrade is the Favorite Color flex, allow an immediate change.
        if (id === 'favoriteFlex') {
            // Allow immediate change once by setting a short-lived flag.
            gameState.favoriteChangeAllowedNow = true;
            // Clear any cooldown until the player actually changes it.
            gameState.favoriteChangeAvailableUntil = 0;
            // Persist state and ensure Settings UI will show the change button enabled.
            saveGame();
            // If settings modal is open, update its controls right away.
            try {
                // If settings modal is visible, update the change button state and status text.
                const changeBtn = document.getElementById('change-favorite-button');
                const statusP = document.getElementById('favorite-change-status');
                if (changeBtn) {
                    changeBtn.disabled = false;
                    changeBtn.classList.remove('disabled');
                }
                if (statusP) {
                    statusP.textContent = 'You can change your favorite color now. After changing it, a 50 minute cooldown will begin.';
                }
            } catch (e) {
                console.warn('Failed to update settings UI after purchasing Favorite Color upgrade.', e);
            }
        }
    }
}

function performRainbow() {
    if (gameState.rebirthPoints < RAINBOW_RP_REQ) return;

    const rainbowGain = getRainbowPointsFor(gameState.rebirthPoints);
    gameState.rainbowPoints += rainbowGain;
    gameState.timesRainbowed++;
    
    showNotification(`Rainbow! You gained +${formatNumber(rainbowGain)} Rainbow Points.`);

    resetForRainbow();

    colorListEl.innerHTML = '';
    resetMixerUI();
    gameState.hasMixedOnce = true; // Mark as mixed on first rainbow
    updateUI();
}

function resetForRainbow() {
    const preservedState = {
        rainbowPoints: gameState.rainbowPoints,
        timesRainbowed: gameState.timesRainbowed,
        rainbowUpgrades: gameState.rainbowUpgrades,
        transparencyPoints: gameState.transparencyPoints,
        timesTransformed: gameState.timesTransformed,
        hasUnlockedTransparency: gameState.hasUnlockedTransparency, // Preserve flag for Transparency tab persistence
        transparencyUpgrades: gameState.transparencyUpgrades,
        level: gameState.level,
        xp: gameState.xp,
        hasMixedOnce: gameState.hasMixedOnce, // Preserve this state
        randomColorCooldown: gameState.randomColorCooldown, // Preserve cooldown
        favoriteColorName: gameState.favoriteColorName,
        favoriteColorHex: gameState.favoriteColorHex,
        favoriteColorChosen: gameState.favoriteColorChosen,
        favoriteRewardClaimed: gameState.favoriteRewardClaimed
    };

    // Reset everything to default (clears Rebirth progress)
    colorConfig = getDefaultColorConfig();
    gameState = getDefaultGameState();

    // Restore all preserved progress.
    Object.assign(gameState, preservedState);
    
    // Re-apply any permanent effects from purchased rainbow upgrades onto the fresh state.
    if (gameState.rainbowUpgrades.brown) {
        gameState.colors.black.unlocked = true;
        gameState.colors.black.level = 1;
        gameState.colors.red.level = 4;
        gameState.colors.green.level = 4;
        gameState.colors.blue.level = 4;
    }
    if (gameState.rainbowUpgrades.grey) {
        // These are rebirth upgrades that are granted automatically.
        gameState.rebirthUpgrades.maxGreen = true;
        gameState.rebirthUpgrades.maxBlue = true;
    }
    if (gameState.rainbowUpgrades.crimson) {
         ['yellow', 'purple', 'cyan'].forEach(cId => {
            if (gameState.colors[cId]) {
                gameState.colors[cId].unlocked = true;
                gameState.colors[cId].level = 4;
            }
        });
    }
    // Apply Max Brown start levels (overrides rainbow upgrades if higher)
    if (gameState.rebirthUpgrades.maxBrown) {
        ['red', 'green', 'blue'].forEach(cId => {
            if (gameState.colors[cId] && gameState.colors[cId].level < 8) {
                gameState.colors[cId].level = 8;
            }
        });
    }

    // Apply permanent transparency auto-purchases
    applyPermanentAutoPurchases();

    populateCompletedMixes(); // Call new function here

    // Also reset cooldowns, just in case.
    gameState.randomColorCooldown = 0;
    aiGeneratingColor = false;
}

// --- NEW: TRANSPARENCY & LEVEL SYSTEM --- //

const TRANSPARENCY_RP_REQ = 7.5;

function getTransparencyPointsFor(rainbowPoints) {
    if (rainbowPoints < TRANSPARENCY_RP_REQ) return 0;
    return Math.pow(rainbowPoints / TRANSPARENCY_RP_REQ, 0.5); // Slower scaling
}

function updateTransparencyUI() {
    // The transparency tab should remain visible permanently once 'Max Pink' is purchased,
    // as indicated by gameState.hasUnlockedTransparency being true, or after the first Transparency reset.
    // This flag is preserved across Rebirth and Rainbow resets.
    const showTransparencyTab = gameState.hasUnlockedTransparency || gameState.timesTransformed > 0;

    if (showTransparencyTab) {
        transparencyTabBtn.style.display = 'inline-block';
    } else {
        transparencyTabBtn.style.display = 'none';
        return;
    }

    const canTransform = gameState.rainbowPoints >= TRANSPARENCY_RP_REQ;
    if (canTransform) {
        const transparencyGain = getTransparencyPointsFor(gameState.rainbowPoints);
        transparencyButtonEl.disabled = false;
        transparencyButtonEl.textContent = `+${formatNumber(transparencyGain)} Transparency Points`;
        transparencyRequirementEl.style.display = 'none';
    } else {
        transparencyButtonEl.disabled = true;
        transparencyButtonEl.textContent = 'Go Transparent';
        transparencyRequirementEl.style.display = 'block';
        transparencyRequirementEl.textContent = `You need ${formatNumber(TRANSPARENCY_RP_REQ)} Rainbow Points to perform a Transparency.`;
    }

    if (gameState.timesTransformed > 0) {
        transparencyUpgradesContainerEl.style.display = 'block';
        transparencyPointsTotalEl.textContent = formatNumber(gameState.transparencyPoints);
        updateTransparencyUpgradesList();
    } else {
        transparencyUpgradesContainerEl.style.display = 'none';
    }
}

function updateTransparencyUpgradesList() {
    for (const id in transparencyUpgradesConfig) {
        const config = transparencyUpgradesConfig[id];
        let card = document.getElementById(`transparency-upgrade-${id}`);

        if (config.requires && !config.requires.every(req => gameState.transparencyUpgrades[req])) {
             if (card) card.style.display = 'none';
            continue;
        }
        
        if (!card) {
            card = document.createElement('div');
            card.id = `transparency-upgrade-${id}`;
            card.className = 'rebirth-upgrade-card'; // Reuses styles
            card.innerHTML = `
                <h3>${config.name}</h3>
                <p>${config.description}</p>
                <button class="upgrade-button" data-upgrade-id="${id}"></button>
            `;
            card.querySelector('button').onclick = () => buyTransparencyUpgrade(id);
            transparencyUpgradesListEl.appendChild(card);
        }
        
        card.style.display = 'flex';
        const btn = card.querySelector('button');

        if (gameState.transparencyUpgrades[id]) {
            btn.textContent = 'Purchased';
            btn.disabled = true;
            btn.classList.add('purchased');
        } else {
            btn.textContent = `Buy (${formatNumber(config.cost)} TP)`;
            btn.disabled = gameState.transparencyPoints < config.cost;
            btn.classList.remove('purchased');
        }
    }
}

function buyTransparencyUpgrade(id) {
    const config = transparencyUpgradesConfig[id];
    if (gameState.transparencyPoints >= config.cost && !gameState.transparencyUpgrades[id]) {
        gameState.transparencyPoints -= config.cost;
        gameState.transparencyUpgrades[id] = true;
        playDiscoverySound();
        showNotification(`Purchased Transparency Upgrade: '${config.name}'!`);
        applyPermanentAutoPurchases(); // Re-apply all permanent effects
        updateRebirthUpgradesList();
        updateRainbowUpgradesList();
        updateLevelSystemUI();
        if (id === 'transparentBlue') {
            gameState.colors.rainbow.unlocked = true;
        }
    }
}

function performTransparency() {
    if (gameState.rainbowPoints < TRANSPARENCY_RP_REQ) return;

    const transparencyGain = getTransparencyPointsFor(gameState.rainbowPoints);
    gameState.transparencyPoints += transparencyGain;
    gameState.timesTransformed++;
    
    showNotification(`Transparency! You gained +${formatNumber(transparencyGain)} Transparency Points.`);

    resetForTransparency();

    colorListEl.innerHTML = '';
    resetMixerUI();
    gameState.hasMixedOnce = true; // Mark as mixed on first transparency
    updateUI();
}

function resetForTransparency() {
    const preservedState = {
        transparencyPoints: gameState.transparencyPoints,
        timesTransformed: gameState.timesTransformed,
        transparencyUpgrades: gameState.transparencyUpgrades,
        hasUnlockedTransparency: gameState.hasUnlockedTransparency, // Preserve flag for Transparency tab persistence
        level: gameState.level,
        xp: gameState.xp,
        // hasMixedOnce is reset as part of a new "run"
        randomColorCooldown: gameState.randomColorCooldown, // Preserve cooldown
        favoriteColorName: gameState.favoriteColorName,
        favoriteColorHex: gameState.favoriteColorHex,
        favoriteColorChosen: gameState.favoriteColorChosen,
        favoriteRewardClaimed: gameState.favoriteRewardClaimed
    };

    // Reset everything to default (clears Rebirth and Rainbow progress)
    colorConfig = getDefaultColorConfig();
    gameState = getDefaultGameState();

    // Restore only the preserved transparency-and-above progress.
    Object.assign(gameState, preservedState);
    
    // Re-apply any permanent effects from purchased rainbow upgrades onto the fresh state.
    if (gameState.rainbowUpgrades.brown) {
        gameState.colors.black.unlocked = true;
        gameState.colors.black.level = 1;
        gameState.colors.red.level = 4;
        gameState.colors.green.level = 4;
        gameState.colors.blue.level = 4;
    }
    if (gameState.rainbowUpgrades.grey) {
        // These are rebirth upgrades that are granted automatically.
        gameState.rebirthUpgrades.maxGreen = true;
        gameState.rebirthUpgrades.maxBlue = true;
    }
    if (gameState.rainbowUpgrades.crimson) {
         ['yellow', 'purple', 'cyan'].forEach(cId => {
            if (gameState.colors[cId]) {
                gameState.colors[cId].unlocked = true;
                gameState.colors[cId].level = 4;
            }
        });
    }
    // Apply Max Brown start levels (overrides rainbow upgrades if higher)
    if (gameState.rebirthUpgrades.maxBrown) {
        ['red', 'green', 'blue'].forEach(cId => {
            if (gameState.colors[cId] && gameState.colors[cId].level < 8) {
                gameState.colors[cId].level = 8;
            }
        });
    }

    // Apply permanent transparency auto-purchases
    applyPermanentAutoPurchases();

    populateCompletedMixes(); // Call new function here

    // Also reset cooldowns, just in case.
    gameState.randomColorCooldown = 0;
    aiGeneratingColor = false;
}

function applyPermanentAutoPurchases() {
    if (gameState.transparencyUpgrades.transparentRed) {
        ['maxRed', 'maxGreen', 'maxBlue', 'maxPurple', 'maxCyan'].forEach(id => {
            gameState.rebirthUpgrades[id] = true;
        });
    }
    if (gameState.transparencyUpgrades.transparentGreen) {
        gameState.rainbowUpgrades.crimson = true;
        gameState.colors.white.unlocked = true;
        gameState.colors.white.level = 1;
        gameState.colors.black.unlocked = true;
        gameState.colors.black.level = 1;
    }
    if (gameState.transparencyUpgrades.transparentBlue) {
        gameState.colors.rainbow.unlocked = true;
        // The level will be handled in the main loop to ensure it's always 1
        gameState.colors.rainbow.level = 1;
    }
    if (gameState.transparencyUpgrades.transparentWhite) {
        gameState.colors.rainbow.unlocked = true;
        // The level will be handled in the main loop to ensure it's always 1
        gameState.colors.rainbow.level = 1;
    }
}

function getXPForNextLevel(level) {
    if (level === 1) return 100;
    return Math.floor(100 * Math.pow(1.5, level - 1));
}

function addXP(amount) {
    if (gameState.level >= 50) return;

    gameState.xp += amount;
    showNotification(`+${amount} XP`);

    let xpNeeded = getXPForNextLevel(gameState.level);
    while (gameState.xp >= xpNeeded && gameState.level < 50) {
        gameState.level++;
        gameState.xp -= xpNeeded;
        showNotification(`Level up! You are now Level ${gameState.level}!`);
        xpNeeded = getXPForNextLevel(gameState.level);
    }
    updateLevelSystemUI();
}

function getRarityChances(level) {
    if (level === 1) return { epic: 0, legendary: 0, mythic: 0, divine: 0 };
    if (level === 2) return { epic: 1, legendary: 0, mythic: 0, divine: 0 };
    if (level === 3) return { epic: 2, legendary: 0.3, mythic: 0, divine: 0 };
    if (level === 4) return { epic: 3, legendary: 1, mythic: 0.1, divine: 0 };
    if (level === 5) return { epic: 5, legendary: 1.5, mythic: 0.2, divine: 0 };
    if (level === 6) return { epic: 7, legendary: 2, mythic: 0.3, divine: 0.1 };
    
    const baseLevel8 = { epic: 10, legendary: 2.5, mythic: 0.7, divine: 0.1 };
    const levelsAbove8 = level - 8;
    return {
        epic: baseLevel8.epic + levelsAbove8 * 0.9,
        legendary: baseLevel8.legendary + levelsAbove8 * 0.10,
        mythic: baseLevel8.mythic + levelsAbove8 * 0.03,
        divine: baseLevel8.divine + levelsAbove8 * 0.01
    };
}


function updateLevelSystemUI() {
    if (gameState.transparencyUpgrades.transparentRed) {
        levelSystemContainer.style.display = 'block';
        playerLevelEl.textContent = gameState.level;

        if (gameState.level >= 50) {
            xpTextEl.textContent = "MAX LEVEL";
            xpBarEl.style.width = '100%';
        } else {
            const xpNeeded = getXPForNextLevel(gameState.level);
            xpTextEl.textContent = `XP: ${formatNumber(gameState.xp)} / ${formatNumber(xpNeeded)}`;
            xpBarEl.style.width = `${(gameState.xp / xpNeeded) * 100}%`;
        }
        
        const chances = getRarityChances(gameState.level);
        epicChanceEl.textContent = chances.epic.toFixed(2);
        legendaryChanceEl.textContent = chances.legendary.toFixed(2);
        mythicChanceEl.textContent = chances.mythic.toFixed(2);
        divineChanceEl.textContent = chances.divine.toFixed(2);

    } else {
        levelSystemContainer.style.display = 'none';
    }
}

const FAVORITE_CHANGE_COOLDOWN_MS = 50 * 60 * 1000; // 50 minutes in milliseconds

// --- UTILITIES & HELPERS --- //
function isLight(hex) {
    if (!hex || hex.length < 4) return false;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    // Adjusted threshold to make yellow (#ffdc00) classify as 'dark' for white text
    return (r * 0.299 + g * 0.587 + b * 0.114) > 186; 
}

function hexToRgb(hex) {
    if (!hex || hex.length < 7) return '0, 0, 0'; 
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `${r}, ${g}, ${b}`; 
}

function getRandomHexColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

/**
 * Formats a number with K, M, B, etc. suffixes, or scientific notation.
 * @param {number} num The number to format.
 * @param {boolean} [forceNonScientific=false] If true, forces non-scientific notation regardless of settings.
 * @returns {string} The formatted number string.
 */
function formatNumber(num, forceNonScientific = false) {
    num = Number(num);
    if (!Number.isFinite(num)) {
        return 'N/A';
    }

    if (settings.showScientific && !forceNonScientific) {
        // Use toExponential, then remove the '+' sign if present
        return num.toExponential(2).replace('e+', 'e');
    } else {
        // Non-scientific notation logic
        if (num < 100) { 
            return num.toFixed(1);
        } else if (num < 1000) { 
            return num.toFixed(0); 
        }

        const suffixes = [
            "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc",
            "Ud", "Dd", "Td", "Qd", "QN" 
        ];
        
        const power = Math.floor(Math.log10(num) / 3);
        const scaledNum = num / Math.pow(10, power * 3);
        const suffix = suffixes[power] || "";

        // Determine precision for suffixed numbers
        if (scaledNum >= 100 || (scaledNum % 1 === 0 && num >= 1000)) { 
            return scaledNum.toFixed(0) + suffix;
        } else if (scaledNum >= 10) { 
            return scaledNum.toFixed(1) + suffix;
        } else { 
            return scaledNum.toFixed(2) + suffix;
        }
    }
}

// Random Color button update function
function updateRandomColorButton() {
    const isPurpleUpgradePurchased = gameState.rebirthUpgrades.maxPurple;
    
    if (isPurpleUpgradePurchased) {
        randomColorButton.style.display = 'inline-block';
        randomColorDescription.style.display = 'none';

        if (aiGeneratingColor) { // Use new flag here
            randomColorButton.disabled = true;
            randomColorButton.textContent = "Generating...";
        } else if (gameState.randomColorCooldown > 0) {
            randomColorButton.disabled = true;
            randomColorButton.textContent = `Cooldown: ${gameState.randomColorCooldown.toFixed(1)}s`;
        } else {
            randomColorButton.disabled = false;
            randomColorButton.textContent = "Get Random Color";
        }
    } else {
        randomColorButton.style.display = 'none';
        randomColorDescription.style.display = 'block';
    }
}

// NEW function: Scroll to top
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// NEW: Scroll to bottom
function scrollToBottomColors() {
    window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'smooth'
    });
}

// Get the currently active tab ID
function getActiveTabId() {
    const activeTabLink = document.querySelector('.tab-link.active');
    if (activeTabLink) {
        // Extract tab name from onclick attribute, e.g., openTab(event, 'Colors') -> 'Colors'
        const match = activeTabLink.getAttribute('onclick').match(/'([^']+)'/);
        return match ? match[1] : null;
    }
    return null;
}

// NEW function: Toggle scroll button visibility
function toggleScrollButtonsVisibility() {
    const activeTabId = getActiveTabId();
    // Only show if 'Colors' tab is active AND the document is scrollable
    const isScrollable = document.documentElement.scrollHeight > document.documentElement.clientHeight;
    const isScrolledDown = window.scrollY > 100;
    const isAtBottom = (window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 10;

    if (activeTabId === 'Colors' && isScrollable) {
        scrollToBottomBtn.style.display = isAtBottom ? 'none' : 'flex';
        scrollToTopBtn.style.display = isScrolledDown ? 'flex' : 'none';
    } else {
        scrollToBottomBtn.style.display = 'none';
        scrollToTopBtn.style.display = 'none';
    }

    // Keep the tab bar visible/clickable when scrolling inside the Colors tab:
    try {
        const tabsEl = document.querySelector('.tabs');
        if (!tabsEl) return;
        // When on Colors tab and page is scrolled past header, fix the tabs to the top
        if (activeTabId === 'Colors' && window.scrollY > 80) {
            tabsEl.classList.add('fixed');
        } else {
            tabsEl.classList.remove('fixed');
        }
    } catch (e) {
        console.error('Error toggling fixed tabs:', e);
    }
}

function openTab(evt, tabName) {
    Array.from(document.getElementsByClassName('tab-content')).forEach(tab => tab.style.display = 'none');
    Array.from(document.getElementsByClassName('tab-link')).forEach(link => link.classList.remove('active'));
    document.getElementById(tabName).style.display = 'block';
    evt.currentTarget.classList.add('active');

    // If we just mixed a color, and the player now opens the Colors tab, jump instantly to the bottom
    if (tabName === 'Colors' && scrollToBottomOnNextColorsOpen) {
        scrollToBottomOnNextColorsOpen = false;
        // Instant jump to bottom (no smooth behavior)
        window.scrollTo(0, document.documentElement.scrollHeight);
    }
    // If opening Mixer tab, ensure mixer UI is correctly set up for 2 or 3 slots and jump instantly to top
    if (tabName === 'Mixer') {
        // Instant jump to top (no smooth behavior)
        window.scrollTo(0, 0);
        resetMixerUI();
        checkMixerState();
        // Tutorial progression: when entering Mixer at the right step
        if (gameState.tutorialActive && gameState.tutorialStage === 2) {
            setTutorialStage(3);
        }
    }
    // NEW: Update scroll button visibility whenever tab changes
    toggleScrollButtonsVisibility();
}
window.openTab = openTab; 

function showNotification(message) {
    const container = document.getElementById('notification-container');
    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.textContent = message;
    container.appendChild(notif);
    setTimeout(() => notif.remove(), 3000); // Notification disappears after 3 seconds
}

function launchConfetti() {
    confetti({
        particleCount: 150,
        spread: 90,
        origin: { y: 0.6 }
    });
}

// --- Offline Earnings Modal Functions ---
function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    let parts = [];
    if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
    if (hours % 24 > 0) parts.push(`${hours % 24} hour${hours % 24 > 1 ? 's' : ''}`);
    if (minutes % 60 > 0) parts.push(`${minutes % 60} minute${minutes % 60 > 1 ? 's' : ''}`);
    // If less than a minute but more than 0 seconds, show seconds
    if (parts.length === 0 && seconds > 0) parts.push(`${seconds % 60} second${seconds % 60 > 1 ? 's' : ''}`);

    return parts.length > 0 ? parts.join(', ') : 'a moment';
}

function showOfflineEarningsModal(durationMs, earnings) {
    offlineTimeEl.textContent = formatDuration(durationMs);
    offlineMoneyEl.textContent = formatNumber(earnings);
    offlineEarningsModal.style.display = 'flex'; // Show the modal

    offlineAcceptButton.onclick = () => {
        offlineEarningsModal.style.display = 'none'; // Hide the modal
    };
}

// --- Favorite Color Helper Functions --- //
function renderFavoriteColorResults(query) {
    favoriteResultsContainer.innerHTML = '';
    selectedFavoriteColorName = null;
    selectedFavoriteColorHex = null;
    favoriteReadyButton.disabled = true;

    if (!query || !colorNameList || colorNameList.length === 0) return;

    const lower = query.toLowerCase();

    // Build a set of discovered color NAMES (case-insensitive) to exclude from results
    const discoveredNames = new Set();
    for (const id in colorConfig) {
        const cfg = colorConfig[id];
        const state = gameState.colors && gameState.colors[id];
        if (cfg && state && state.unlocked && cfg.name) {
            discoveredNames.add(cfg.name.toLowerCase());
        }
    }

    // Always exclude the player's current favorite (if set)
    if (gameState.favoriteColorName) {
        discoveredNames.add(gameState.favoriteColorName.toLowerCase());
    }

    // If player is changing favorite (i.e., they already had one), also exclude these specific colors
    const extraProhibited = ['Yellow', 'White', 'Black', 'Cyan', 'Purple'];
    if (gameState.favoriteColorChosen) {
        extraProhibited.forEach(n => discoveredNames.add(n.toLowerCase()));
    }

    // Find matches that start with the query and are NOT in discoveredNames
    const matches = colorNameList
        .filter(entry => {
            if (!entry.name) return false;
            const nameLower = entry.name.toLowerCase();
            if (!nameLower.startsWith(lower)) return false;
            if (discoveredNames.has(nameLower)) return false; // exclude discovered/forbidden names
            return true;
        })
        .slice(0, 250);

    matches.forEach(entry => {
        const option = document.createElement('div');
        option.className = 'favorite-color-option';
        const swatch = document.createElement('span');
        swatch.className = 'favorite-color-swatch';
        swatch.style.backgroundColor = entry.hex || '#000000';
        const label = document.createElement('span');
        label.className = 'favorite-color-label';
        label.textContent = entry.name;
        option.appendChild(swatch);
        option.appendChild(label);

        option.onclick = () => {
            document.querySelectorAll('.favorite-color-option.selected').forEach(el => el.classList.remove('selected'));
            option.classList.add('selected');
            selectedFavoriteColorName = entry.name;
            selectedFavoriteColorHex = entry.hex || '#000000';
            favoriteReadyButton.disabled = false;
        };

        favoriteResultsContainer.appendChild(option);
    });
}

async function showFavoritePickerModalIfNeeded() {
    if (gameState.favoriteColorChosen) return;
    await ensureColorNameListLoaded();
    renderFavoriteColorResults('');
    favoriteSearchInput.value = '';
    favoritePickerModal.style.display = 'flex';
}

function closeFavoritePickerModal() {
    favoritePickerModal.style.display = 'none';
}

function checkFavoriteColorUnlocked() {
    if (!gameState.favoriteColorChosen || !gameState.favoriteColorName) return false;
    for (const id in colorConfig) {
        const cfg = colorConfig[id];
        const state = gameState.colors[id];
        if (cfg && state && state.unlocked && cfg.name === gameState.favoriteColorName) {
            return true;
        }
    }
    return false;
}

function triggerFavoriteRewardIfNeeded() {
    if (!checkFavoriteColorUnlocked() || gameState.favoriteRewardClaimed) return;
    let rewardText = '';
    let rewardExtra = '';
    if (gameState.timesTransformed > 0) {
        gameState.transparencyPoints += 1;
        rewardText = "Good job on getting your favorite color! Here's your reward:";
        rewardExtra = "You received 1 Transparency Point.";
    } else if (gameState.timesRainbowed > 0) {
        gameState.rainbowPoints += 1.5;
        rewardText = "Good job on getting your favorite color! Here's your reward:";
        rewardExtra = "You received 1.5 Rainbow Points.";
    } else if (gameState.timesRebirthed > 0) {
        gameState.rebirthPoints += 25;
        rewardText = "Good job on getting your favorite color! Here's your reward:";
        rewardExtra = "You received 25 Rebirth Points.";
    } else {
        const easy = ['Red', 'Green', 'Blue'].includes(gameState.favoriteColorName);
        if (easy) {
            gameState.chroma += 25_000;
            rewardText = "Seems like your favorite color was too easy, so you only get 25k points for it. Great job on getting it tho!";
            rewardExtra = "";
        } else {
            gameState.chroma += 100_000_000;
            rewardText = "Good job on getting your favorite color! Here's your reward:";
            rewardExtra = "You received 100M Chroma.";
        }
    }
    gameState.favoriteRewardClaimed = true;
    pendingFavoriteRewardText = rewardText;
    pendingFavoriteRewardExtra = rewardExtra;
    saveGame();
    showFavoriteRewardModal();
}

function showFavoriteRewardModal() {
    favoriteRewardTextEl.textContent = pendingFavoriteRewardText;
    favoriteRewardExtraEl.textContent = pendingFavoriteRewardExtra;
    favoriteRewardModal.style.display = 'flex';
}

// --- AUDIO --- //
let audioCtx;
let musicStarted = false; 

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Play background music on first user interaction
    if (backgroundMusic && !musicStarted) {
        backgroundMusic.volume = settings.musicVolume; 
        backgroundMusic.play().then(() => {
            console.log("Background music started.");
            musicStarted = true;
        }).catch(error => {
            console.error("Failed to play background music:", error);
            // This might happen if user interaction isn't direct enough for some browsers
        });
    }

    // Existing sound effects initialization (oscillator, gain, etc.) remains
}

function playSound(type, freq, duration) {
    if (!audioCtx) return;
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.01);
    
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    oscillator.start(audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
    oscillator.stop(audioCtx.currentTime + duration);
}

function playUpgradeSound() { playSound('triangle', 600, 0.2); }
function playDiscoverySound() { playSound('sine', 800, 0.5); }

// --- SAVE/LOAD & INITIALIZATION --- //
function saveIndex() {
    const toSave = {
        indexUnlockCounter,
        colorIndexStats
    };
    try {
        localStorage.setItem(INDEX_SAVE_KEY, JSON.stringify(toSave));
    } catch (e) {
        console.warn('Failed to save index stats', e);
    }
}

function loadIndex() {
    const raw = localStorage.getItem(INDEX_SAVE_KEY);
    if (!raw) {
        colorIndexStats = {};
        indexUnlockCounter = 0;
        return;
    }
    try {
        const data = JSON.parse(raw);
        colorIndexStats = data.colorIndexStats || {};
        indexUnlockCounter = data.indexUnlockCounter || 0;
    } catch (e) {
        console.warn('Failed to load index stats', e);
        colorIndexStats = {};
        indexUnlockCounter = 0;
    }
}

function saveGame() {
    const saveData = {
        lastActiveTime: Date.now(), // Store current time on save
        gameState,
        colorConfig,
        settings 
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    saveIndex();
    showNotification("Game Saved!");
}

function loadGame() {
    const savedData = localStorage.getItem(SAVE_KEY);
    if (savedData) {
        isFirstVisit = false;
        const loadedSave = JSON.parse(savedData);
        
        // Load settings first
        if (loadedSave.settings) {
            Object.assign(settings, loadedSave.settings);
            // Ensure background music volume is restored from the saved settings object
            if (backgroundMusic && typeof settings.musicVolume === 'number') {
                backgroundMusic.volume = settings.musicVolume;
            }
        }
        
        // Load dynamic color config
        if(loadedSave.colorConfig) {
            colorConfig = loadedSave.colorConfig;
            // Ensure components array are sorted for consistent keys
            for (const id in colorConfig) {
                if (colorConfig[id].components) {
                    // Ensure components are always stored as sorted arrays
                    colorConfig[id].components = [...colorConfig[id].components].sort();
                }
            }
        }

        // Deep merge to ensure new colors from updates are included
        const defaultState = getDefaultGameState();
        gameState = defaultState; 

        if(loadedSave.gameState) {
            const loadedState = loadedSave.gameState;
            // Load core stats
            gameState.chroma = loadedState.chroma || 0;
            gameState.randomColorCooldown = loadedState.randomColorCooldown || 0; // NEW: Load cooldown
            
            // --- Migration for completedMixes (old `aiMixedPairs` or string-joined `completedMixes`) ---
            gameState.completedMixes = []; // Reset to new format (array of arrays)
            const oldSavedMixes = loadedState.completedMixes || loadedState.aiMixedPairs || []; // Can be string array or array of arrays
            
            if (Array.isArray(oldSavedMixes) && oldSavedMixes.length > 0) {
                if (typeof oldSavedMixes[0] === 'string') { // It's an array of strings, old format
                    const allKnownColorIds = Object.keys(colorConfig); 

                    oldSavedMixes.forEach(oldKeyString => {
                        let components = [];
                        
                        // Prioritize parsing as a 2-color mix, assuming the first '_' is the delimiter
                        const firstUnderscoreIndex = oldKeyString.indexOf('_');
                        if (firstUnderscoreIndex !== -1 && firstUnderscoreIndex !== oldKeyString.length -1) { 
                            const part1 = oldKeyString.substring(0, firstUnderscoreIndex);
                            const part2 = oldKeyString.substring(firstUnderscoreIndex + 1);
                            
                            if (allKnownColorIds.includes(part1) && allKnownColorIds.includes(part2)) {
                                components = [part1, part2];
                            }
                        } 
                        
                        // Fallback for 3-color mixes or other complex structures
                        // This assumes IDs themselves do not contain underscores other than the AI suffix format.
                        if (components.length === 0) {
                            const parts = oldKeyString.split('_');
                            // Check if all split parts correspond to existing color IDs
                            if (parts.length >= 2 && parts.every(p => allKnownColorIds.includes(p))) {
                                components = parts;
                            }
                        }

                        if (components.length > 0) {
                            const sortedComponents = [...components].sort();
                            if (!gameState.completedMixes.some(existingMix => arraysContainSameElements(existingMix, sortedComponents))) {
                                gameState.completedMixes.push(sortedComponents);
                            }
                        } else {
                            console.warn(`Skipping unable to parse old completed mix key: ${oldKeyString}`);
                        }
                    });
                } else { // It's already in array of arrays format
                    gameState.completedMixes = oldSavedMixes;
                }
            }
            // --- End migration for completedMixes ---

            // Load rebirth stats, ensuring defaults if not present
            gameState.rebirthPoints = loadedState.rebirthPoints || 0;
            gameState.timesRebirthed = loadedState.timesRebirthed || 0; 
            gameState.hasMixedOnce = loadedState.hasMixedOnce || false; // Load mix state
            if (loadedState.rebirthUpgrades) {
                Object.assign(gameState.rebirthUpgrades, loadedState.rebirthUpgrades);
            }
             // Load rainbow stats, ensuring defaults if not present
            gameState.rainbowPoints = loadedState.rainbowPoints || 0;
            gameState.timesRainbowed = loadedState.timesRainbowed || 0;
            if (loadedState.rainbowUpgrades) {
                Object.assign(gameState.rainbowUpgrades, loadedState.rainbowUpgrades);
            }

            // Load transparency/level data
            gameState.transparencyPoints = loadedState.transparencyPoints || 0;
            gameState.timesTransformed = loadedState.timesTransformed || 0;
            // The `hasUnlockedTransparency` flag is designed to make the tab persist across prestige resets.
            gameState.hasUnlockedTransparency = loadedState.hasUnlockedTransparency || false; 
            if (loadedState.transparencyUpgrades) {
                Object.assign(gameState.transparencyUpgrades, loadedState.transparencyUpgrades);
            }
            gameState.level = loadedState.level || 1;
            gameState.xp = loadedState.xp || 0;
            gameState.favoriteColorName = loadedState.favoriteColorName || null;
            gameState.favoriteColorHex = loadedState.favoriteColorHex || null;
            gameState.favoriteColorChosen = loadedState.favoriteColorChosen || false;
            gameState.favoriteRewardClaimed = loadedState.favoriteRewardClaimed || false;
            gameState.initialFavoriteColorName = loadedState.initialFavoriteColorName || null;
            gameState.tutorialActive = loadedState.tutorialActive || false;
            gameState.tutorialStage = loadedState.tutorialStage || 0;
            gameState.tutorialCompleted = loadedState.tutorialCompleted || false;


            // Load saved settings into gameState as well for persistence
            if (loadedState.settings) {
                Object.assign(gameState.settings, loadedState.settings);
            }
            
            for (const id in loadedState.colors) {
                if (gameState.colors[id]) { 
                    Object.assign(gameState.colors[id], loadedState.colors[id]);
                } else { 
                    gameState.colors[id] = loadedState.colors[id];
                }
            }
        }

        // After loading favorite state, update the dynamic name of the Rainbow "Favorite color" upgrade
        if (gameState.initialFavoriteColorName) {
            rainbowUpgradesConfig.favoriteFlex.name = gameState.initialFavoriteColorName;
        } else {
            rainbowUpgradesConfig.favoriteFlex.name = 'Favorite Color';
        }

        // Calculate offline earnings AFTER game state is fully loaded
        const lastActiveTime = loadedSave.lastActiveTime || 0;
        const currentTime = Date.now();
        let offlineEarnings = 0;
        let offlineDurationMs = 0;

        if (lastActiveTime > 0) { // Only calculate if there's a previous active time
            offlineDurationMs = currentTime - lastActiveTime;
            if (offlineDurationMs > 0) { // Only positive duration means earnings
                const offlineDurationSeconds = offlineDurationMs / 1000;
                const currentCPS = calculateTotalCPS(); // Calculate CPS based on loaded game state
                offlineEarnings = currentCPS * offlineDurationSeconds * 0.01; // 1%
                
                if (offlineEarnings > 0) {
                    gameState.chroma += offlineEarnings; // Add earnings to total immediately
                    showOfflineEarningsModal(offlineDurationMs, offlineEarnings); // Show modal
                }
            }
        }

    } else {
        gameState = getDefaultGameState();
        isFirstVisit = true;
        // Default name for Rainbow favorite upgrade before a favorite is chosen
        rainbowUpgradesConfig.favoriteFlex.name = 'Favorite Color';
    }
    
    // Load index stats separately
    loadIndex();
    
    // Populate completedMixes based on unlocked colors after loading/initializing gameState
    populateCompletedMixes(); 

     // Apply loaded settings after loading game state
    settings.useAlternativeMix = gameState.settings.useAlternativeMix || false;
    settings.showRgb = gameState.settings.showRgb || false;
    settings.showScientific = gameState.settings.showScientific || false; 
    settings.hideMixedColors = gameState.settings.hideMixedColors || false;
    settings.mobileMixerSort = gameState.settings.mobileMixerSort !== undefined ? gameState.settings.mobileMixerSort : 'default';
    settings.mixerSort = gameState.settings.mixerSort !== undefined ? gameState.settings.mixerSort : (gameState.settings.mobileMixerSort || 'default'); // Restore mixer sort preference
    settings.musicVolume = gameState.settings.musicVolume !== undefined ? gameState.settings.musicVolume : 0.2;
    settings.indexColumns = gameState.settings.indexColumns !== undefined ? gameState.settings.indexColumns : 6;
    settings.indexSort = gameState.settings.indexSort !== undefined ? gameState.settings.indexSort : settings.indexSort;
    settings.indexSearch = gameState.settings.indexSearch !== undefined ? gameState.settings.indexSearch : '';
    settings.similarSortReferenceHex = gameState.settings.similarSortReferenceHex || null;
    settings.similarSortReferenceName = gameState.settings.similarSortReferenceName || null;
    similarSortReferenceHex = settings.similarSortReferenceHex;
    similarSortReferenceName = settings.similarSortReferenceName;

    // If the mixer sort dropdown exists at load time, apply the saved value
    try {
        if (mixerSortEl) mixerSortEl.value = settings.mixerSort || 'default';
    } catch (e) {
        console.warn('Mixer sort element not available on settings restore:', e);
    }

    // Apply initial index column count to CSS
    document.documentElement.style.setProperty('--index-columns', settings.indexColumns);

    // After loading everything, mark existing unlocked colors into the index so "Unlocked first" works.
    markExistingColorsInIndex();

    updateDraggableColors(); 
}

// --- Tutorial Logic --- //

function updateTutorialPanel(text) {
    if (!tutorialPanel || !tutorialTextEl) return;
    tutorialTextEl.textContent = text;
    tutorialPanel.style.display = 'block';
}

function hideTutorialPanel() {
    if (!tutorialPanel) return;
    tutorialPanel.style.display = 'none';
}

function updateTutorialLocks() {
    const stage = gameState.tutorialStage;
    const tabLinks = document.querySelectorAll('.tab-link');
    const upgradeButtons = document.querySelectorAll('.color-card .upgrade-button');
    const mixerSlotsEls = document.querySelectorAll('.mixer-slot');

    // Reset general states
    tabLinks.forEach(btn => {
        btn.disabled = false;
        btn.classList.remove('tutorial-highlight');
    });
    upgradeButtons.forEach(btn => {
        btn.disabled = false;
        btn.classList.remove('tutorial-action-highlight');
    });
    mixerSlotsEls.forEach(slot => {
        slot.classList.remove('tutorial-action-highlight');
    });
    mixButton.classList.remove('tutorial-action-highlight');

    // Stage-specific locking & highlighting
    if (stage === 1) {
        // Highlight upgrade buttons in Colors tab
        upgradeButtons.forEach(btn => {
            btn.classList.add('tutorial-action-highlight');
        });
    } else if (stage >= 2 && stage <= 4) {
        // Only Mixer tab enabled and highlighted
        tabLinks.forEach(btn => {
            const label = btn.textContent.trim();
            if (label === 'Mixer') {
                btn.disabled = false;
                btn.classList.add('tutorial-highlight');
            } else {
                btn.disabled = true;
                btn.classList.remove('tutorial-highlight');
            }
        });

        // Disable color upgrades while focusing on mixer-related actions
        upgradeButtons.forEach(btn => {
            btn.disabled = true;
            btn.classList.remove('tutorial-action-highlight');
        });

        if (stage === 3) {
            // Highlight mixer slots for dragging/dropping colors
            mixerSlotsEls.forEach(slot => {
                slot.classList.add('tutorial-action-highlight');
            });
        }

        if (stage === 4) {
            // Highlight the Mix button itself
            mixButton.classList.add('tutorial-action-highlight');
        }
    }
}

function setTutorialStage(stage) {
    gameState.tutorialStage = stage;

    if (!gameState.tutorialActive || gameState.tutorialCompleted) {
        hideTutorialPanel();
        updateTutorialLocks();
        return;
    }

    if (stage === 0) {
        hideTutorialPanel();
    } else if (stage === 1) {
        updateTutorialPanel("Upgrade at least 2 colors to level 10.");
    } else if (stage === 2) {
        updateTutorialPanel("Now go to mixer to combine the colors!");
    } else if (stage === 3) {
        updateTutorialPanel("Now drag colors from the lower panel to the 'Drop Color' slots!");
    } else if (stage === 4) {
        updateTutorialPanel("Great! Now mix them, as one Yellow gives more than Red and Green combined! You don't lose either of them.");
    }

    updateTutorialLocks();
}

function startTutorialIfEligible() {
    // Only ever start if tutorial isn't already done/active and no higher-layer progress exists
    if (gameState.tutorialCompleted || gameState.tutorialActive) return;
    if (gameState.timesRebirthed > 0 || gameState.timesRainbowed > 0 || gameState.timesTransformed > 0) return;

    // First, check the "fresh start" condition: Red at level 1, Green & Blue at 0, and no other colors progressed
    const redState   = gameState.colors.red   || { level: 0, unlocked: false };
    const greenState = gameState.colors.green || { level: 0, unlocked: false };
    const blueState  = gameState.colors.blue  || { level: 0, unlocked: false };

    const hasBaseStarterLevels = (
        redState.level === 1 &&
        greenState.level === 0 &&
        blueState.level === 0
    );

    const noOtherProgress = Object.entries(gameState.colors).every(([id, c]) => {
        if (id === 'red')   return c.level === 1;
        if (id === 'green') return c.level === 0 && !c.unlocked;
        if (id === 'blue')  return c.level === 0 && !c.unlocked;
        // Any other color must be completely untouched
        return (!c.unlocked && c.level === 0);
    });

    const isFreshStarterState = hasBaseStarterLevels && noOtherProgress;

    // If that isn't true, fall back to checking if this is actually the first visit
    if (!isFreshStarterState && !isFirstVisit) {
        return;
    }

    gameState.tutorialActive = true;
    setTutorialStage(1);
}

function onTutorialMixCompleted() {
    if (!gameState.tutorialActive || gameState.tutorialStage !== 4) return;
    // Mark tutorial as pending completion; final modal is shown after any favorite reward modal
    tutorialFinalPending = true;
    // Keep panel visible until the completion modal appears
}

function resetGame() {
    if (confirm("Are you sure you want to reset all your progress? This cannot be undone.")) {
        localStorage.removeItem(SAVE_KEY);
        // NOTE: Index data is intentionally NOT cleared here.
        // Reset colorConfig to its default state, removing any generated colors
        colorConfig = getDefaultColorConfig();
        // Get the default game state
        gameState = getDefaultGameState();
        // Reset settings
        settings = { useAlternativeMix: false, showRgb: false, showScientific: false, hideMixedColors: false, mobileMixerSort: 'default', musicVolume: 0.2 }; // NEW
        // Reset the dynamic Rainbow favorite upgrade name until a new favorite is chosen
        rainbowUpgradesConfig.favoriteFlex.name = 'Favorite Color';
        // Ensure favorite color is re-chosen and reward can be earned again
        gameState.favoriteColorName = null;
        gameState.favoriteColorHex = null;
        gameState.favoriteColorChosen = false;
        gameState.favoriteRewardClaimed = false;
        // Reset tutorial state
        gameState.tutorialActive = false;
        gameState.tutorialStage = 0;
        gameState.tutorialCompleted = false;
        tutorialFinalPending = false;
        // Populate completed mixes for the default state
        populateCompletedMixes();
        // Reset sort dropdown to default
        mixerSortEl.value = 'default';
        // Clear the UI of old color cards before re-rendering
        colorListEl.innerHTML = '';
        resetMixerUI();
        updateUI();
        showNotification("Game has been reset.");
        // Close modals that might be open
        settingsModal.style.display = 'none';
        guideModal.style.display = 'none';
        favoritePickerModal.style.display = 'none';
        favoriteRewardModal.style.display = 'none';
        tutorialCompleteModal.style.display = 'none';
        // Ask for a new favorite color and start tutorial for the fresh game
        showFavoritePickerModalIfNeeded();
    }
}

function setupSettingsModal() {
    settingsButton.onclick = () => {
        // Update control state before showing
        volumeSlider.value = settings.musicVolume;

        // Update favorite color display (read-only)
        if (gameState.favoriteColorChosen && gameState.favoriteColorName) {
            if (favoriteSettingsNameEl) {
                favoriteSettingsNameEl.textContent = gameState.favoriteColorName;
            }
            if (favoriteSettingsSwatchEl) {
                favoriteSettingsSwatchEl.style.backgroundColor = gameState.favoriteColorHex || '#000000';
            }
        } else {
            if (favoriteSettingsNameEl) {
                favoriteSettingsNameEl.textContent = 'Not chosen yet';
            }
            if (favoriteSettingsSwatchEl) {
                favoriteSettingsSwatchEl.style.backgroundColor = 'transparent';
            }
        }
        settingClickMixCheckbox.checked = settings.useAlternativeMix;
        settingShowRgbCheckbox.checked = settings.showRgb;
        settingScientificNotationCheckbox.checked = settings.showScientific; 
        settingHideMixedCheckbox.checked = settings.hideMixedColors;
        
        // Disable level reset button if level system not unlocked
        const resetButton = document.getElementById('reset-level-button');
        if(resetButton) {
            resetButton.disabled = !gameState.transparencyUpgrades.transparentRed;
        }

        // Manage the "Change Favorite Color" button availability and status text.
        const changeFavBtn = document.getElementById('change-favorite-button');
        const favStatusP = document.getElementById('favorite-change-status');

        // Ensure gameState properties exist
        if (gameState.favoriteChangeAvailableUntil === undefined) gameState.favoriteChangeAvailableUntil = 0;
        if (gameState.favoriteChangeAllowedNow === undefined) gameState.favoriteChangeAllowedNow = false;

        // If player has the rainbow upgrade, the control becomes available; otherwise it stays disabled.
        const hasFavoriteUpgrade = !!gameState.rainbowUpgrades.favoriteFlex;
        if (!hasFavoriteUpgrade) {
            if (changeFavBtn) changeFavBtn.disabled = true;
            if (favStatusP) favStatusP.textContent = 'Unlock this in the Rainbow tab.';
        } else {
            // If we have an immediate allowance (from purchase) and they haven't used it yet
            if (gameState.favoriteChangeAllowedNow) {
                if (changeFavBtn) changeFavBtn.disabled = false;
                if (favStatusP) favStatusP.textContent = 'You can change your favorite color now. After changing it, a 50 minute cooldown will begin.';
            } else if (gameState.favoriteChangeAvailableUntil && gameState.favoriteChangeAvailableUntil > Date.now()) {
                // Cooldown running: show remaining time and disable button
                if (changeFavBtn) changeFavBtn.disabled = true;
                const remainingMs = gameState.favoriteChangeAvailableUntil - Date.now();
                const minutes = Math.floor(remainingMs / 60000);
                const seconds = Math.floor((remainingMs % 60000) / 1000);
                if (favStatusP) favStatusP.textContent = `Next change available in ${minutes}m ${seconds}s.`;
            } else {
                // No immediate allowance and no running cooldown -> enable change
                if (changeFavBtn) changeFavBtn.disabled = false;
                if (favStatusP) favStatusP.textContent = 'You can change your favorite color now.';
            }
        }

        settingsModal.style.display = 'flex';
    };
    settingsCloseButton.onclick = () => {
        settingsModal.style.display = 'none';
    };
    settingsModal.onclick = (e) => {
        if (e.target === settingsModal) {
            settingsModal.style.display = 'none';
        }
    };

    // NEW: Volume Slider Handler
    volumeSlider.oninput = (e) => {
        const newVolume = parseFloat(e.target.value);
        settings.musicVolume = newVolume;
        gameState.settings.musicVolume = newVolume;
        if (backgroundMusic) {
            backgroundMusic.volume = newVolume;
        }
        saveGame(); // Persist immediately
    };
    
    settingClickMixCheckbox.onchange = (e) => {
        settings.useAlternativeMix = e.target.checked;
        gameState.settings.useAlternativeMix = e.target.checked; 
        // If turning off alternative mode, ensure no colors are selected
        if (!settings.useAlternativeMix) {
             document.querySelectorAll('.draggable-color.selected-for-mix').forEach(el => {
                el.classList.remove('selected-for-mix');
            });
        }
        updateDraggableColors(); 
        showNotification(`Different Color Mix ${settings.useAlternativeMix ? 'Enabled' : 'Disabled'}`);
        saveGame(); // Persist immediately
    };

    settingShowRgbCheckbox.onchange = (e) => {
        settings.showRgb = e.target.checked;
        gameState.settings.showRgb = e.target.checked; 
        // No need to call updateUI here, the main loop will handle it.
        showNotification(`Displaying color codes as ${settings.showRgb ? 'RGB' : 'HEX'}`);
        saveGame(); // Persist immediately
    };

    settingScientificNotationCheckbox.onchange = (e) => {
        settings.showScientific = e.target.checked;
        gameState.settings.showScientific = e.target.checked; 
        updateUI(); 
        showNotification(`Scientific Notation ${settings.showScientific ? 'Enabled' : 'Disabled'}`);
        saveGame(); // Persist immediately
    };
    
    settingHideMixedCheckbox.onchange = (e) => {
        settings.hideMixedColors = e.target.checked;
        gameState.settings.hideMixedColors = e.target.checked;
        updateDraggableColors(); // Update the list immediately
        showNotification(`Hiding mixed colors ${settings.hideMixedColors ? 'Enabled' : 'Disabled'}`);
        saveGame(); // Persist immediately
    };

    const indexColumnsSlider = document.getElementById('setting-index-columns');
    if (indexColumnsSlider) {
        indexColumnsSlider.value = settings.indexColumns;
        indexColumnsSlider.oninput = (e) => {
            const value = parseInt(e.target.value, 10) || 6;
            settings.indexColumns = value;
            gameState.settings.indexColumns = value;
            document.documentElement.style.setProperty('--index-columns', value);
        };
    }

    // Hook up the Change Favorite Color button and its cooldown display
    const changeFavoriteButton = document.getElementById('change-favorite-button');
    const favoriteChangeStatusP = document.getElementById('favorite-change-status');

    // Helper to update countdown display every second while modal is open
    let favoriteCooldownInterval = null;
    function startFavoriteCooldownTicker() {
        if (favoriteCooldownInterval) clearInterval(favoriteCooldownInterval);
        favoriteCooldownInterval = setInterval(() => {
            if (!favoriteChangeStatusP) return;
            if (gameState.favoriteChangeAllowedNow) {
                favoriteChangeStatusP.textContent = 'You can change your favorite color now. After changing it, a 50 minute cooldown will begin.';
                if (changeFavoriteButton) changeFavoriteButton.disabled = false;
                return;
            }
            const until = gameState.favoriteChangeAvailableUntil || 0;
            const remaining = until - Date.now();
            if (remaining > 0) {
                const minutes = Math.floor(remaining / 60000);
                const seconds = Math.floor((remaining % 60000) / 1000);
                favoriteChangeStatusP.textContent = `Next change available in ${minutes}m ${seconds}s.`;
                if (changeFavoriteButton) changeFavoriteButton.disabled = true;
            } else {
                favoriteChangeStatusP.textContent = 'You can change your favorite color now.';
                if (changeFavoriteButton) changeFavoriteButton.disabled = !gameState.rainbowUpgrades.favoriteFlex ? true : false;
            }
        }, 1000);
    }

    if (changeFavoriteButton) {
        // Initially ensure button reflects current state
        changeFavoriteButton.disabled = !gameState.rainbowUpgrades.favoriteFlex || (!gameState.favoriteChangeAllowedNow && (gameState.favoriteChangeAvailableUntil || 0) > Date.now());
        changeFavoriteButton.onclick = () => {
            // Open the favorite picker modal allowing immediate change; when a new favorite is chosen,
            // the existing favoriteReadyButton handler will process it. To distinguish this change action
            // from a first-time pick, set a temporary flag.
            gameState._changingFavoriteFromSettings = true;
            // Show the favorite picker modal
            favoritePickerModal.style.display = 'flex';
        };
    }

    // Start cooldown ticker while settings modal may be open
    startFavoriteCooldownTicker();

    // Level Reset Button
    const resetLevelButton = document.getElementById('reset-level-button');
    if (resetLevelButton) {
        resetLevelButton.onclick = () => {
            if (!gameState.transparencyUpgrades.transparentRed) {
                showNotification("Player Level system is not unlocked yet.");
                return;
            }
            if (confirm("Are you sure you want to reset your Player Level to 1? This cannot be undone.")) {
                gameState.level = 1;
                gameState.xp = 0;
                updateLevelSystemUI();
                showNotification("Player Level has been reset to 1.");
                settingsModal.style.display = 'none';
            }
        };
    }
}

// --- NEW: Guide Modal Setup ---
function setupGuideModal() {
    // Show the modal
    guideButton.onclick = () => {
        guideModal.style.display = 'flex';
        // Reset to main menu view every time it's opened
        guideContentSections.forEach(section => section.style.display = 'none');
        guideMainMenu.style.display = 'block';
    };

    // Hide the modal
    const closeGuideModal = () => {
        guideModal.style.display = 'none';
    };
    guideCloseButton.onclick = closeGuideModal;
    guideModal.onclick = (e) => {
        if (e.target === guideModal) {
            closeGuideModal();
        }
    };

    // Handle switching to a content view
    guideMenuButtons.forEach(button => {
        button.onclick = () => {
            const targetId = button.dataset.target;
            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                guideMainMenu.style.display = 'none';
                targetSection.style.display = 'block';
            }
        };
    });

    // Handle going back to the main menu
    guideBackButtons.forEach(button => {
        button.onclick = () => {
            guideContentSections.forEach(section => section.style.display = 'none');
            guideMainMenu.style.display = 'block';
        };
    });
}


// --- MAIN GAME LOOP --- //

function init() {
    document.addEventListener('click', initAudio, { once: true });
    loadGame(); // Load game state and color config
    populateCompletedMixes(); // Ensure completedMixes is fully populated after load or new game init
    setupDragAndDrop();
    setupSettingsModal();
    setupGuideModal(); // Setup the new guide modal

    // Favorite picker event bindings
    if (favoriteSearchInput) {
        favoriteSearchInput.addEventListener('input', (e) => {
            renderFavoriteColorResults(e.target.value.trim());
        });
    }
    if (favoriteReadyButton) {
        favoriteReadyButton.onclick = () => {
            if (!selectedFavoriteColorName) return;

            // If this selection was triggered from the Settings "Change" flow, treat it as a change and start cooldown.
            const isChangeFromSettings = !!gameState._changingFavoriteFromSettings;
            // Apply the new favorite
            gameState.favoriteColorName = selectedFavoriteColorName;
            gameState.favoriteColorHex = selectedFavoriteColorHex;
            gameState.favoriteColorChosen = true;
            gameState.favoriteRewardClaimed = false; // allow reward for this run

            // If this is the first favorite color of this run, lock it in for the Rainbow upgrade name
            if (!gameState.initialFavoriteColorName) {
                gameState.initialFavoriteColorName = selectedFavoriteColorName;
                rainbowUpgradesConfig.favoriteFlex.name = selectedFavoriteColorName;
                // Refresh Rainbow upgrades UI if visible so the new name shows up
                updateRainbowUpgradesList();
            }

            // If this was a change initiated via settings AND the player had the upgrade, start the 50-minute cooldown.
            if (isChangeFromSettings && gameState.rainbowUpgrades.favoriteFlex) {
                // Start the 50-minute cooldown after changing favorite from Settings
                gameState.favoriteChangeAvailableUntil = Date.now() + FAVORITE_CHANGE_COOLDOWN_MS;
                // Clear the immediate-allow flag used once after buying the upgrade
                gameState.favoriteChangeAllowedNow = false;
            } else if (!gameState.rainbowUpgrades.favoriteFlex) {
                // If they somehow chose favorite without owning upgrade, just ensure no cooldown is set.
                gameState.favoriteChangeAvailableUntil = 0;
                gameState.favoriteChangeAllowedNow = false;
            }

            // Clear the temporary flag
            delete gameState._changingFavoriteFromSettings;

            saveGame();
            closeFavoritePickerModal();
            // If they already have this color unlocked (e.g., Red/Green/Blue), trigger reward now
            triggerFavoriteRewardIfNeeded();
            // Start tutorial after favorite color is chosen (or changed)
            startTutorialIfEligible();

            // Update settings modal UI if it's open to reflect the new cooldown
            try {
                const favStatusP = document.getElementById('favorite-change-status');
                const changeBtn = document.getElementById('change-favorite-button');
                if (gameState.favoriteChangeAvailableUntil && gameState.favoriteChangeAvailableUntil > Date.now()) {
                    // disable change until cooldown expires
                    if (changeBtn) changeBtn.disabled = true;
                    if (favStatusP) favStatusP.textContent = 'Next change available in 50m 0s.';
                } else {
                    if (changeBtn) changeBtn.disabled = false;
                    if (favStatusP) favStatusP.textContent = 'You can change your favorite color now.';
                }
            } catch (e) {
                // ignore UI update errors
            }
        };
    }
    if (favoriteRewardAcceptButton) {
        favoriteRewardAcceptButton.onclick = () => {
            favoriteRewardModal.style.display = 'none';
        };
    }

    if (tutorialCompleteOkButton) {
        tutorialCompleteOkButton.onclick = () => {
            tutorialCompleteModal.style.display = 'none';
        };
    }

    // Similar color modal events are handled dynamically in openSimilarColorModal()
    
    document.getElementById('save-button').onclick = saveGame;
    document.getElementById('reset-button').onclick = resetGame;
    mixButton.onclick = mixColors;
    rebirthButtonEl.onclick = performRebirth;
    rainbowButtonEl.onclick = performRainbow;
    transparencyButtonEl.onclick = performTransparency;
    randomColorButton.onclick = generateRandomColor; 
    mixerSortEl.onchange = (e) => {
        const value = e.target.value;
        // Persist mixer sort preference so it remains after reloads
        settings.mixerSort = value || 'default';
        if (gameState && gameState.settings) gameState.settings.mixerSort = settings.mixerSort;
        saveGame();

        if (value === 'similar') {
            openSimilarColorModal(() => {
                updateDraggableColors();
            });
        } else {
            updateDraggableColors();
        }
    };
    scrollToBottomBtn.onclick = scrollToBottomColors; // NEW
    scrollToTopBtn.onclick = scrollToTop; // NEW

    // Save game automatically when player leaves the website
    window.addEventListener('beforeunload', saveGame);

    // Main Game Loop
    setInterval(() => {
        const cps = calculateTotalCPS();
        gameState.chroma += cps / 10; 

        // Handle Rainbow color special income
        if (gameState.colors.rainbow?.unlocked) {
            gameState.chroma += (cps * 0.25) / 10;
             // Ensure it's always level 1 and cannot be upgraded
            gameState.colors.rainbow.level = 1;
        }
        
        // Update random color cooldown
        if (gameState.randomColorCooldown > 0) {
            gameState.randomColorCooldown -= 0.1; 
            if (gameState.randomColorCooldown < 0) {
                gameState.randomColorCooldown = 0;
            }
        }
        
        updateUI(); 

        // Check favorite color reward condition each tick
        triggerFavoriteRewardIfNeeded();

        // Show tutorial completion modal only after favorite reward (if any)
        if (tutorialFinalPending && favoriteRewardModal.style.display !== 'flex') {
            tutorialFinalPending = false;
            tutorialCompleteModal.style.display = 'flex';
            // Tutorial is fully finished; unlock everything
            gameState.tutorialActive = false;
            gameState.tutorialCompleted = true;
            setTutorialStage(0);
        }
    }, 100);
    
    // Initial UI setup based on loaded state
    resetMixerUI(); 
    updateUI();
    updateLevelSystemUI(); // Explicitly call to ensure it appears on load
    toggleScrollButtonsVisibility(); // NEW: Call on init as well

    // Show favorite color picker for new players
    showFavoritePickerModalIfNeeded();
    // If this is a fresh game with no upgrades/progress, tutorial will start after favorite color selection

    window.addEventListener('scroll', toggleScrollButtonsVisibility);
    window.addEventListener('resize', toggleScrollButtonsVisibility);
    
    // Index modal bindings
    setupIndexModal();

    console.log("Idle Colors initialized!");
}

init();

/* --- Similar Color Sorting Modal --- */

function renderSimilarColorResults(query) {
    const resultsContainer = document.getElementById('similar-color-results');
    if (!resultsContainer) return;

    resultsContainer.innerHTML = '';

    if (!colorNameList || colorNameList.length === 0) return;

    const trimmed = (query || '').trim().toLowerCase();
    let filtered = colorNameList;

    if (trimmed) {
        filtered = colorNameList.filter(entry =>
            entry.name && entry.name.toLowerCase().includes(trimmed)
        );
    }

    filtered.slice(0, 250).forEach(entry => {
        const option = document.createElement('div');
        option.className = 'favorite-color-option';
        const swatch = document.createElement('span');
        swatch.className = 'favorite-color-swatch';
        swatch.style.backgroundColor = entry.hex || '#000000';
        const label = document.createElement('span');
        label.className = 'favorite-color-label';
        label.textContent = entry.name;
        option.appendChild(swatch);
        option.appendChild(label);

        option.onclick = () => {
            similarSortReferenceHex = entry.hex || '#000000';
            similarSortReferenceName = entry.name || 'Unknown Color';
            settings.similarSortReferenceHex = similarSortReferenceHex;
            settings.similarSortReferenceName = similarSortReferenceName;
            gameState.settings.similarSortReferenceHex = similarSortReferenceHex;
            gameState.settings.similarSortReferenceName = similarSortReferenceName;

            const modal = document.getElementById('similar-color-modal');
            if (modal) modal.style.display = 'none';
        };

        resultsContainer.appendChild(option);
    });
}

function openSimilarColorModal(onCloseCallback) {
    ensureColorNameListLoaded().then(() => {
        const modal = document.getElementById('similar-color-modal');
        const searchInput = document.getElementById('similar-color-search');
        const resultsContainer = document.getElementById('similar-color-results');
        if (!modal || !searchInput || !resultsContainer) {
            console.warn('Similar color modal elements not found.');
            if (typeof onCloseCallback === 'function') onCloseCallback();
            return;
        }

        // Initial state
        searchInput.value = '';
        renderSimilarColorResults('');

        modal.style.display = 'flex';

        const handleInput = (e) => {
            renderSimilarColorResults(e.target.value);
        };
        const handleClickOutside = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
                cleanup();
            }
        };

        function cleanup() {
            searchInput.removeEventListener('input', handleInput);
            modal.removeEventListener('click', handleClickOutside);
            if (typeof onCloseCallback === 'function') {
                onCloseCallback();
            }
        }

        searchInput.addEventListener('input', handleInput);
        modal.addEventListener('click', handleClickOutside);
    });
}

/* --- INDEX LOGIC --- */

function rarityToIndex(rarity) {
    if (!rarity) return -1;
    const index = rarityOrder.indexOf(rarity);
    return index === -1 ? -1 : index;
}

function recordColorIndexDiscovery(name, hex, production, rarity) {
    if (!name) return;
    const key = name.toLowerCase();
    if (!colorIndexStats[key]) {
        indexUnlockCounter += 1;
        colorIndexStats[key] = {
            name,
            hex,
            highestRarity: rarity || null,
            highestProduction: production || 0,
            timesGotten: 1,
            firstUnlockOrder: indexUnlockCounter,
            everUnlocked: true
        };
    } else {
        const entry = colorIndexStats[key];
        entry.timesGotten += 1;
        entry.hex = hex || entry.hex;
        const currentR = rarityToIndex(entry.highestRarity);
        const incomingR = rarityToIndex(rarity);
        if (incomingR > currentR) {
            entry.highestRarity = rarity;
        }
        if (typeof production === 'number' && production > entry.highestProduction) {
            entry.highestProduction = production;
        }
        entry.everUnlocked = true;
    }
    saveIndex();
}

function markExistingColorsInIndex() {
    // At load, ensure any already-unlocked colors are at least marked as seen
    for (const id in colorConfig) {
        const cfg = colorConfig[id];
        const state = gameState.colors[id];
        if (!cfg || !state || !state.unlocked) continue;
        const name = cfg.name;
        const key = name.toLowerCase();
        const production = getProduction(id);
        if (!colorIndexStats[key]) {
            indexUnlockCounter += 1;
            colorIndexStats[key] = {
                name,
                hex: cfg.css,
                highestRarity: cfg.rarity || null,
                highestProduction: production || 0,
                timesGotten: 1,
                firstUnlockOrder: indexUnlockCounter,
                everUnlocked: true
            };
        } else {
            const entry = colorIndexStats[key];
            entry.everUnlocked = true;
            entry.hex = entry.hex || cfg.css;
            const currentR = rarityToIndex(entry.highestRarity);
            const incomingR = rarityToIndex(cfg.rarity);
            if (incomingR > currentR) {
                entry.highestRarity = cfg.rarity;
            }
            if (production > entry.highestProduction) {
                entry.highestProduction = production;
            }
            if (!entry.firstUnlockOrder) {
                indexUnlockCounter += 1;
                entry.firstUnlockOrder = indexUnlockCounter;
            }
            if (!entry.timesGotten || entry.timesGotten < 1) {
                entry.timesGotten = 1;
            }
        }
    }
    saveIndex();
}

function setupIndexModal() {
    if (!indexButton || !indexModal) return;

    indexButton.onclick = () => {
        // Open the modal immediately
        indexModal.style.display = 'flex';

        // Ensure the user's last chosen sort is applied
        indexSortSelect.value = (settings.indexSort) ? settings.indexSort : 'name_asc';

        // Restore previous search query if any
        if (settings.indexSearch) {
            indexSearchInput.value = settings.indexSearch;
            indexSearchQuery = settings.indexSearch.toLowerCase();
        } else {
            indexSearchInput.value = '';
            indexSearchQuery = '';
        }

        // Show a quick placeholder while data loads
        if (indexGridEl) {
            indexGridEl.innerHTML = '<p style="text-align:center;">Index is loading...</p>';
        }

        // Ensure the color name list is loaded before rendering the grid
        ensureColorNameListLoaded().then(() => {
            indexVisibleCount = 300;
            indexSortMode = indexSortSelect.value || 'name_asc';
            indexDetailView.style.display = 'none';
            indexGridView.style.display = 'block';
            indexBackToGridButton.style.display = 'none';
            if (indexToolbar) indexToolbar.style.display = 'flex';
            renderIndexGrid();
        }).catch(err => {
            console.error('Failed to load color name list for Index:', err);
            if (indexGridEl) {
                indexGridEl.innerHTML = '<p style="text-align:center;color:#f88;">Failed to load Index data.</p>';
            }
        });
    };

    indexCloseButton.onclick = () => {
        indexModal.style.display = 'none';
    };

    indexModal.addEventListener('click', (e) => {
        if (e.target === indexModal) {
            indexModal.style.display = 'none';
        }
    });

    indexSortSelect.onchange = () => {
        const value = indexSortSelect.value;
        // Persist chosen index sort to settings so it remains after reload
        settings.indexSort = value;
        if (gameState && gameState.settings) gameState.settings.indexSort = value;
        saveGame();

        if (value === 'similar') {
            openSimilarColorModalForIndex(() => {
                indexSortMode = 'similar';
                indexVisibleCount = 300;
                renderIndexGrid();
            });
        } else {
            indexSortMode = value;
            indexVisibleCount = 300;
            renderIndexGrid();
        }
    };

    indexSearchInput.addEventListener('input', (e) => {
        indexSearchQuery = e.target.value.toLowerCase();
        indexVisibleCount = 300;
        // Persist search query so it remains between openings and sessions
        settings.indexSearch = e.target.value || '';
        if (gameState && gameState.settings) gameState.settings.indexSearch = settings.indexSearch;
        saveGame();
        renderIndexGrid();
    });

    indexShowMoreButton.onclick = () => {
        // Preserve the currently selected sort so "Show More" doesn't force A-Z
        indexSortMode = indexSortSelect.value || indexSortMode || 'name_asc';
        indexVisibleCount += 300;
        renderIndexGrid();
    };

    indexResetButton.onclick = () => {
        if (!confirm('Reset Index stats? This does not reset your game progress.')) return;
        colorIndexStats = {};
        indexUnlockCounter = 0;
        saveIndex();
        // Immediately re-mark current colors as obtained
        markExistingColorsInIndex();
        indexVisibleCount = 300;
        renderIndexGrid();
    };

    // Save index modal state when it is closed via close button
    indexCloseButton.onclick = () => {
        // Persist index sort/search into game settings
        settings.indexSort = indexSortSelect.value || settings.indexSort;
        settings.indexSearch = indexSearchInput.value || '';
        if (gameState && gameState.settings) {
            gameState.settings.indexSort = settings.indexSort;
            gameState.settings.indexSearch = settings.indexSearch;
        }
        saveGame();
        indexModal.style.display = 'none';
    };

    indexBackToGridButton.onclick = () => {
        indexDetailView.style.display = 'none';
        indexGridView.style.display = 'block';
        indexBackToGridButton.style.display = 'none';
        if (indexToolbar) indexToolbar.style.display = 'flex';
    };
}

function getAllIndexEntries() {
    if (!colorNameList) return [];
    return colorNameList.map(entry => {
        const name = entry.name || 'Unknown';
        const key = name.toLowerCase();
        const stats = colorIndexStats[key] || null;
        return {
            name,
            hex: entry.hex || '#000000',
            stats,
            everUnlocked: !!(stats && stats.everUnlocked),
            firstUnlockOrder: stats && stats.firstUnlockOrder ? stats.firstUnlockOrder : Number.MAX_SAFE_INTEGER,
            highestProduction: stats && typeof stats.highestProduction === 'number' ? stats.highestProduction : 0,
            highestRarityIndex: stats && stats.highestRarity ? rarityToIndex(stats.highestRarity) : -1
        };
    });
}

function renderIndexGrid() {
    if (!indexGridEl) return;
    const entries = getAllIndexEntries();
    if (entries.length === 0) {
        indexGridEl.innerHTML = '<p style="text-align:center;">Index is loading...</p>';
        // Update counter even when loading to keep UI consistent
        const countEl = document.getElementById('index-count');
        if (countEl) countEl.textContent = `0 / ${colorNameList ? colorNameList.length : 0}`;
        return;
    }

    // filter by search
    const filtered = entries.filter(e => {
        if (!indexSearchQuery) return true;
        return e.name.toLowerCase().includes(indexSearchQuery);
    });

    // sort
    const sorted = filtered.slice().sort((a, b) => {
        switch (indexSortMode) {
            case 'name_desc':
                return b.name.localeCompare(a.name);
            case 'rainbow':
            case 'rainbow_rev': {
                const hA = getHue(a.hex);
                const hB = getHue(b.hex);
                const dir = indexSortMode === 'rainbow' ? 1 : -1;
                return (hA - hB) * dir;
            }
            case 'prod_desc':
                if (a.highestProduction !== b.highestProduction) {
                    return b.highestProduction - a.highestProduction;
                }
                return b.everUnlocked - a.everUnlocked || a.name.localeCompare(b.name);
            case 'rarity_desc':
                if (a.highestRarityIndex !== b.highestRarityIndex) {
                    return b.highestRarityIndex - a.highestRarityIndex;
                }
                return b.everUnlocked - a.everUnlocked || a.name.localeCompare(b.name);
            case 'unlocked_first':
                if (a.everUnlocked && b.everUnlocked) {
                    return a.firstUnlockOrder - b.firstUnlockOrder;
                }
                if (a.everUnlocked && !b.everUnlocked) return -1;
                if (!a.everUnlocked && b.everUnlocked) return 1;
                return a.name.localeCompare(b.name);
            case 'locked_first':
                if (a.everUnlocked && !b.everUnlocked) return 1;
                if (!a.everUnlocked && b.everUnlocked) return -1;
                if (a.everUnlocked && b.everUnlocked) {
                    return a.firstUnlockOrder - b.firstUnlockOrder;
                }
                return a.name.localeCompare(b.name);
            case 'similar': {
                if (!indexSimilarReferenceHex) return 0;
                const ref = hexToRgbArraySafe(indexSimilarReferenceHex);
                const aRgb = hexToRgbArraySafe(a.hex);
                const bRgb = hexToRgbArraySafe(b.hex);
                const da = colorDistanceSq(aRgb, ref);
                const db = colorDistanceSq(bRgb, ref);
                return da - db;
            }
            case 'name_asc':
            default:
                return a.name.localeCompare(b.name);
        }
    });

    // Update discovered counter: number unlocked (everUnlocked true) / total available names
    // NOTE: count must be total unlocked across all names, unaffected by current search/filter
    const allEntries = getAllIndexEntries();
    const discoveredCount = allEntries.reduce((acc, e) => acc + (e.stats && e.stats.everUnlocked ? 1 : 0), 0);
    const totalCount = (colorNameList && colorNameList.length) ? colorNameList.length : allEntries.length;
    const countEl = document.getElementById('index-count');
    if (countEl) {
        countEl.textContent = `${discoveredCount} / ${totalCount}`;
    }

    const toRender = sorted.slice(0, indexVisibleCount);
    indexGridEl.innerHTML = '';
    toRender.forEach(entry => {
        const square = document.createElement('div');
        square.className = 'index-square';
        square.style.backgroundColor = entry.hex;
        const inner = document.createElement('div');
        inner.className = 'index-square-inner';
        const label = document.createElement('div');
        label.className = 'index-square-label ' + (entry.everUnlocked ? 'unlocked' : 'locked');
        label.textContent = entry.name;
        inner.appendChild(label);
        square.appendChild(inner);
        square.onclick = () => openIndexDetail(entry);
        indexGridEl.appendChild(square);
    });

    // Show more button visibility
    if (sorted.length > indexVisibleCount) {
        indexShowMoreButton.style.display = 'block';
    } else {
        indexShowMoreButton.style.display = 'none';
    }
}

function openIndexDetail(entry) {
    if (!indexDetailContent) return;
    indexGridView.style.display = 'none';
    indexDetailView.style.display = 'block';
    indexBackToGridButton.style.display = 'none';
    if (indexToolbar) indexToolbar.style.display = 'none';

    const stats = entry.stats || null;
    const hex = entry.hex || '#000000';
    const rgb = hexToRgb(hex);

    const highestRarity = stats && stats.highestRarity ? stats.highestRarity : 'Unknown';
    const highestProdText = stats && stats.highestProduction && stats.highestProduction > 0
        ? formatNumber(stats.highestProduction)
        : 'Unknown';
    const timesGotten = stats && typeof stats.timesGotten === 'number' ? stats.timesGotten : 0;
    const unlockedText = stats && stats.everUnlocked ? 'Unlocked' : 'Not discovered yet';
    const rarityClass = highestRarity !== 'Unknown' ? `rarity-${highestRarity.toLowerCase()}` : '';

    indexDetailContent.innerHTML = `
        <div class="index-detail-card">
            <button class="upgrade-button index-detail-back">Back</button>
            <div id="index-detail-color-name">${entry.name}</div>
            <div class="index-detail-status-row">
                <span class="index-detail-status ${stats && stats.everUnlocked ? 'status-unlocked' : 'status-locked'}">
                    ${unlockedText}
                </span>
                <span class="index-detail-badge ${rarityClass}">
                    ${highestRarity}
                </span>
            </div>
            <div id="index-detail-swatch" style="background-color:${hex};"></div>
            <dl id="index-detail-stats">
                <dt>HEX</dt>
                <dd>${hex.toUpperCase()}</dd>
                <dt>RGB</dt>
                <dd>${rgb}</dd>
                <dt>Highest production</dt>
                <dd>${highestProdText}</dd>
                <dt>Times gotten</dt>
                <dd>${timesGotten}</dd>
            </dl>
        </div>
    `;

    const backBtn = indexDetailContent.querySelector('.index-detail-back');
    if (backBtn) {
        backBtn.onclick = () => {
            indexDetailView.style.display = 'none';
            indexGridView.style.display = 'block';
            if (indexToolbar) indexToolbar.style.display = 'flex';
        };
    }
}

function openSimilarColorModalForIndex(onChosen) {
    ensureColorNameListLoaded().then(() => {
        const modal = document.getElementById('similar-color-modal');
        const searchInput = document.getElementById('similar-color-search');
        const resultsContainer = document.getElementById('similar-color-results');
        if (!modal || !searchInput || !resultsContainer) {
            console.warn('Similar color modal elements not found for Index.');
            if (typeof onChosen === 'function') onChosen();
            return;
        }

        // initial
        searchInput.value = '';
        renderSimilarColorResults('');

        modal.style.display = 'flex';

        const handleInput = (e) => {
            renderSimilarColorResults(e.target.value);
        };

        const handleClickOutside = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
                cleanup();
            }
        };

        const originalClickHandler = resultsContainer.onclick;
        resultsContainer.onclick = (e) => {
            const optionEl = e.target.closest('.favorite-color-option');
            if (!optionEl) return;
            // find name from label
            const label = optionEl.querySelector('.favorite-color-label');
            const name = label ? label.textContent : null;
            if (!name) return;
            const entry = colorNameList.find(c => c.name === name);
            if (!entry) return;
            indexSimilarReferenceHex = entry.hex || '#000000';
            modal.style.display = 'none';
            cleanup();
        };

        function cleanup() {
            searchInput.removeEventListener('input', handleInput);
            modal.removeEventListener('click', handleClickOutside);
            resultsContainer.onclick = originalClickHandler || null;
            if (typeof onChosen === 'function') onChosen();
        }

        searchInput.addEventListener('input', handleInput);
        modal.addEventListener('click', handleClickOutside);
    });
}