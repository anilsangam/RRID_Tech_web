/**
 * cmsStore.js
 * Central dynamic CMS reader + merge layer for RID Tech website.
 * Reads overrides stored in MongoDB Atlas (CmsContent collection) managed by D:\ridtechweb\admin-panel
 * and seamlessly merges them over default code baselines.
 */

const mongoose = require('mongoose');
const CmsContent = require('./CmsContent');
const { defaultHeaderConfig, defaultFooterConfig } = require('./defaultNavigation');
const homeModel = require('./homeModel');
const aboutModel = require('./aboutModel');
const serviceModel = require('./serviceModel');
const technologyModel = require('./technologyModel');
const projectModel = require('./projectModel');
const insightsModel = require('./insightsModel');
const careerModel = require('./careerModel');
const contactModel = require('./contactModel');
const hackathonModel = require('./hackathonModel');

function clone(val) {
    return JSON.parse(JSON.stringify(val));
}

function isPlainObject(v) {
    return v && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge(base, override) {
    if (override === undefined || override === null) return clone(base);
    if (Array.isArray(override)) return clone(override);
    if (!isPlainObject(base) || !isPlainObject(override)) return override;
    const out = clone(base);
    Object.keys(override).forEach((k) => {
        if (override[k] !== undefined) {
            out[k] = isPlainObject(override[k]) && isPlainObject(out[k])
                ? deepMerge(out[k], override[k])
                : clone(override[k]);
        }
    });
    return out;
}

function getDefaultsMap() {
    return {
        navbar: defaultHeaderConfig,
        footer: defaultFooterConfig,
        home: {
            ...clone(homeModel),
            hero: {
                ...clone(homeModel.hero),
                headline: 'Next-Gen IT Software & Scalable Product Engineering',
                videoUrl: 'https://res.cloudinary.com/pfaousij/video/upload/v1784703429/banners/plijjvsg4ylfkiz9acsb.mp4'
            },
            featuredSection: {
                heading: "Featured projects and software systems we've built.",
                subtitle: 'Digital products, client platforms, and custom software engineered for performance and impact.'
            }
        },
        about: {
            visibility: {
                overviewBand: true,
                videoShowcase: true,
                story: true,
                missionVision: true,
                capabilities: true,
                process: true,
                team: true,
                techStack: true,
                whyChooseUs: true,
                cta: true
            },
            ...clone(aboutModel)
        },
        services: {
            visibility: {
                overview: true,
                'product-engineering': true,
                'design-cloud-intelligence': true,
                'digital-growth-marketing': true,
                franchise: true,
                cta: true
            },
            hero: clone(serviceModel.hero),
            heroVideoUrl: '/assets/videos/servicevideo.mp4',
            overview: clone(serviceModel.overview),
            overviewStats: clone(serviceModel.overviewStats),
            categories: clone(serviceModel.categories)
        },
        technologies: {
            hero: clone(technologyModel.hero),
            heroVideoUrl: '/assets/videos/devopsaidata.mp4',
            overview: clone(technologyModel.overview),
            overviewStats: clone(technologyModel.overviewStats),
            categories: clone(technologyModel.categories)
        },
        projects: {
            heroTitle: 'Engineering Digital Products That Drive Real Impact',
            heroVideoUrl: '/assets/videos/fronbackmobile.mp4',
            heroImage: '/assets/images/projects-devices-cutout.png',
            categories: clone(projectModel.categories),
            projects: clone(projectModel.projects)
        },
        insights: {
            visibility: {
                eventGallery: true,
                technologyBlog: true,
                eventOverview: true,
                eventCards: true,
                blogOverview: true,
                blogCards: true
            },
            overviewStats: clone(insightsModel.overviewStats),
            eventGallery: clone(insightsModel.eventGallery),
            technologyBlog: clone(insightsModel.technologyBlog)
        },
        careers: {
            visibility: clone(careerModel.visibility || { joinTeam: true, currentOpenings: true, internships: true, hackInnovates: true }),
            overviewStats: clone(careerModel.overviewStats),
            joinTeam: clone(careerModel.joinTeam),
            openings: clone(careerModel.openings),
            internships: clone(careerModel.internships),
            hackInnovates: clone(careerModel.hackInnovates),
            hackathonCampaign: clone(hackathonModel.DEFAULT_CAMPAIGN || {})
        },
        contact: {
            hero: clone(contactModel.hero),
            channels: clone(contactModel.channels),
            servicesList: clone(contactModel.servicesList)
        }
    };
}

let cache = { data: {}, expiresAt: 0 };
const CACHE_TTL_MS = 3000;

async function fetchAllOverrides() {
    if (Date.now() < cache.expiresAt) {
        return cache.data;
    }
    if (mongoose.connection.readyState !== 1) {
        return cache.data;
    }
    try {
        const docs = await CmsContent.find({}).lean();
        const map = {};
        docs.forEach((doc) => {
            if (doc && doc.key) {
                map[doc.key] = doc.data || {};
            }
        });
        cache = { data: map, expiresAt: Date.now() + CACHE_TTL_MS };
        return map;
    } catch (err) {
        return cache.data;
    }
}

function invalidateCache() {
    cache = { data: {}, expiresAt: 0 };
}

const LEGACY_SERVICE_MOCKUPS = new Set([
    '/assets/images/PanMyVisas.png',
    '/assets/images/Business-Website.png',
    '/assets/images/projects-devices-clean.png',
    '/assets/images/Treeco.png',
    '/assets/images/project-danamil-web.png',
    '/assets/images/Resharugs.png',
    '/assets/images/project-vipparty-app.png',
    '/assets/images/project-vks-app.png',
    '/assets/images/Studyfi.webp',
    '/assets/images/Colorwhale.png',
    '/assets/images/projects-hero-devices.png',
    '/assets/images/project-ridtech.png',
    '/assets/images/National-Media.png',
    '/assets/images/user_devices.jpg',
    '/assets/images/Selection-India.png',
    '/assets/images/Evian-World.png',
    '/assets/images/image-2.jpg',
    '/assets/images/Sharp.webp',
    '/assets/images/Freshofresh.webp',
    '/assets/images/Egatus.webp',
    '/assets/images/Coppercrafts.png',
    '/assets/images/Nature.webp',
    '/assets/images/VIAALUX.webp',
    '/assets/images/Vijaya-Packaging.webp',
    '/assets/images/project-vipparty.png',
    '/assets/images/project-nishad.png',
    '/assets/images/projects-hero-user.jpg'
]);

function upgradeLegacyServiceImages(merged, base) {
    if (!merged || !Array.isArray(merged.categories) || !base || !Array.isArray(base.categories)) {
        return merged;
    }
    const baseBySlug = {};
    base.categories.forEach((cat) => {
        (cat.items || []).forEach((item) => {
            baseBySlug[item.slug] = item;
        });
    });

    merged.categories.forEach((cat) => {
        (cat.items || []).forEach((item) => {
            const baseItem = baseBySlug[item.slug];
            if (!baseItem) return;
            if (!item.previewImage || LEGACY_SERVICE_MOCKUPS.has(item.previewImage)) {
                item.previewImage = baseItem.previewImage;
            }
            if (Array.isArray(item.cards) && Array.isArray(baseItem.cards)) {
                item.cards.forEach((card, idx) => {
                    if (!card) return;
                    if (!card.image || LEGACY_SERVICE_MOCKUPS.has(card.image)) {
                        const match = baseItem.cards.find((bc) => bc.title === card.title) || baseItem.cards[idx];
                        if (match && match.image) {
                            card.image = match.image;
                        }
                    }
                });
            }
        });
    });
    return merged;
}

function upgradeLegacyInsightsImages(merged, base) {
    if (!merged || !base) return merged;
    ['eventGallery', 'technologyBlog'].forEach((groupKey) => {
        const mergedGroup = merged[groupKey];
        const baseGroup = base[groupKey];
        if (!mergedGroup || !Array.isArray(mergedGroup.items) || !baseGroup || !Array.isArray(baseGroup.items)) {
            return;
        }
        mergedGroup.items.forEach((item, idx) => {
            if (!item) return;
            const curImg = item.coverImage || item.image || '';
            if (!curImg || LEGACY_SERVICE_MOCKUPS.has(curImg)) {
                const match = baseGroup.items.find((bi) => bi.slug === item.slug || bi.title === item.title) || baseGroup.items[idx];
                if (match && match.coverImage) {
                    item.coverImage = match.coverImage;
                }
            }
        });
    });
    return merged;
}

async function getSection(key) {
    const defaults = getDefaultsMap();
    const base = defaults[key] || {};
    const overrides = await fetchAllOverrides();
    if (!overrides[key]) {
        return clone(base);
    }
    const merged = deepMerge(base, overrides[key]);
    if (key === 'services') {
        return upgradeLegacyServiceImages(merged, base);
    }
    if (key === 'insights') {
        return upgradeLegacyInsightsImages(merged, base);
    }
    return merged;
}

function findItemBySlug(categories, slug, itemField) {
    const clean = String(slug || '').toLowerCase().trim();
    for (let i = 0; i < (categories || []).length; i++) {
        const cat = categories[i];
        const items = cat.items || [];
        for (let j = 0; j < items.length; j++) {
            if (items[j].slug === clean) {
                return { category: cat, [itemField]: items[j] };
            }
        }
    }
    return null;
}

module.exports = {
    getDefaultsMap,
    getSection,
    invalidateCache,
    findItemBySlug
};
