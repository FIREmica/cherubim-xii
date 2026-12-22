import type {PlatformRequest,PlatformResponse} from '../../src/platform/http.js';
import {cookie} from '../../src/platform/http.js';
import {readSession as verify} from '../../src/platform/auth.js';
export default function handler(req:PlatformRequest,res:PlatformResponse){const claims=verify(cookie(req,'chx018_session'));if(!claims){res.status(401).json({authenticated:false});return;}res.status(200).json({authenticated:true,role:claims.role,csrf:claims.csrf,expiresAt:claims.exp});}
