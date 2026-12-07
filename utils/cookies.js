export function cookieOptions(){
    const isProd = process.env.Node_ENV === 'production';
    return {httpOnly:true,secure:isProd,sameSite: isProd?'none':'lax'};

}
export const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
