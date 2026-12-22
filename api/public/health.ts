import type {PlatformRequest,PlatformResponse} from '../../src/platform/http.js';
export default function handler(_req:PlatformRequest,res:PlatformResponse){res.status(200).json({ok:true,service:'cherubim-xii',mode:'public-portal',operationalApiConfigured:Boolean(process.env.CHX018_MOTOR_URL),inferenceEnabled:false});}
