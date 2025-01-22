import { Request, Response } from "express";
import axios, { AxiosResponse } from 'axios';


// Define the expected type of the response data
interface HuggingFaceModel {
    author: string;
    authorData: string[];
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


const fetchModelData = async (req: Request, res: Response) => {
    const url = 'https://huggingface.co/models-json?sort=trending&search=+&withCount=true';

    try {
        const response: AxiosResponse<HuggingFaceModel[]> = (await axios.get(url)).data.models;

        // Log or process the data
        console.log('Fetched Models:', response);
    
        // Return the data
        return res.status(200).json({ 
            status: "success",
            data: {
                response,
            }
        });
    } catch (error) {
        console.error('Error in fetchModelData:', error);
        return res.status(500).json({ 
            status: "failure",
            error: {
                message: error.message,
            }
        });
        
    }
}



export default { fetchModelData };