import { Request, Response, NextFunction } from "express";
import axios from 'axios';
import { ApiError } from '../../types/error';
import logger from '../../config/logger';

// Cache configuration
interface CacheEntry {
    data: any;
    timestamp: number;
}

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds
let modelCache: CacheEntry | null = null;

// Define the expected type of the response data
interface HuggingFaceModel {
    author: string;
    authorData: {
        avatarUrl?: string;
        name?: string;
    };
    downloads: number;
    gated: boolean;
    id: string;
    inference: string;
    lastModified: string;
    likes: number;
    pipeline_tag: string;
    private: boolean;
    repoType: string;
    isLikedUser: boolean;
    widgetOutputUrls: string[];
}

interface HuggingFaceResponse {
    models: HuggingFaceModel[];
    count?: number;
}

const fetchModelData = async (req: Request, res: Response, next: NextFunction) => {
    // Check cache first
    if (modelCache && (Date.now() - modelCache.timestamp) < CACHE_TTL) {
        logger.info('Returning cached model data');
        return res.status(200).json({
            status: "success",
            data: modelCache.data,
            cached: true
        });
    }

    const url = 'https://huggingface.co/models-json?sort=trending&search=+&withCount=true';
    logger.info('Fetching huggingface models data');

    try {
        const response = await axios.get<HuggingFaceResponse>(url, {
            timeout: 10000
        });

        const models = response.data.models || [];
        logger.info(`Fetched ${models.length} models from Hugging Face`);
    
        // Update cache
        modelCache = {
            data: models,
            timestamp: Date.now()
        };

        // Return the data
        return res.status(200).json({ 
            status: "success",
            data: models,
            cached: false
        });
    } catch (error) {
        logger.error('Error in fetchModelData:', error);
        
        // If we have cached data, use it as fallback
        if (modelCache) {
            logger.info('Using cached data as fallback due to API error');
            return res.status(200).json({
                status: "success",
                data: modelCache.data,
                cached: true,
                message: "Using cached data due to API error"
            });
        }

        // If no cache, use hardcoded fallback
        return res.status(200).json({
            status: "success",
            data: [
                {
                    id: "mistralai/Mistral-7B-Instruct-v0.2",
                    author: "mistralai",
                    authorData: {
                        avatarUrl: "https://cdn-uploads.huggingface.co/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png"
                    },
                    likes: 1250,
                    downloads: 125000,
                    pipeline_tag: "text-generation"
                },
                {
                    id: "meta-llama/Llama-2-70b-chat-hf",
                    author: "meta-llama",
                    authorData: {
                        avatarUrl: "https://cdn-uploads.huggingface.co/production/uploads/6323db77bc5680719a5f02b2/aYcPRvN0aMGFw9LcTGAr2.png"
                    },
                    likes: 2500,
                    downloads: 350000,
                    pipeline_tag: "text-generation"
                }
            ],
            message: "Fallback data used due to API error"
        });
    }
};

export default { fetchModelData };