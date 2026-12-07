export function getToken(req){
    const header = req.header.authorization;
    if(header && header.startsWith('Bearer'))
        return header.slice(7);
    
    return req.cookies?.token ||null;
}