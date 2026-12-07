export const DAY = 24 * 60 * 60 * 1000;

export function startOfDay(date){
    return new Date(
        Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate()));
}

export function percentChange(oldValue, newValue) {
    if (oldValue === 0) {
        return newValue > 0 ? 100 : 0;
    }

    return Math.round(
        ((newValue - oldValue) / oldValue) * 1000
    ) / 10;
}

function bucketStart(date,period){
    const d = startOfDay(date);
    if (period === 'weekly') d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    if(period==='monthly')d.setUTCDate(1);
    return d;
}

function nextBucket(date,period){
    const d = new Date(date);
    if(period==='weekly')d.setUTCDate(d.getUTCDate()+7);
    else if(period==='monthly')d.setUTCMonth(d.getUTCMonth()+1);
    else d.setUTCDate(d.getUTCDate()+1);
    return d;
}

function bucketLabel(date,period){
    const options = period ==='monthly'?{month:'short',timeZone:'UTC'}:{month:'short', day:'numeric',timeZone:'UTC'};
    return date.toLocaleDateString('en-US', options);
}

export function makeBuckets(period,startDate,endDate){
    const end = endDate?new Date(endDate+ 'T00:00:00.000Z'): startOfDay(new Date());
    const start = startDate? new Date(startDate+'T00:00:00.000Z'): new Date(end);

    if(!startDate){
        if(period==='weekly')start.setUTCDate(end.getUTCDate()-35);
        else if(period==='monthly')start.setUTCMonth(end.getUTCMonth()-5);
        else start.setUTCDate(end.getUTCDate()-6);
    }

    if(isNaN(start)||isNaN(end)) return [];

    const buckets = [];
    let cursor = bucketStart(start,period);
    while(cursor<=end && buckets.length<120){
        const next = nextBucket(cursor,period);
        buckets.push({start:cursor, end:next, label:bucketLabel(cursor,period),isoDate: cursor.toISOString()});
        cursor=next;
    }
    return buckets;
}

export function countByBucket(buckets,dates){
    const counts = buckets.map(()=>0);
    for(const d of dates){
        const i = buckets.findIndex((b)=>d>=b.start && d<b.end);
        if(i!== -1)counts[i]+=1;
    }
    return counts;
}

export function toActivity(id,type,user,message,createdAt){
    return{
        id,
        type,
        actorId:String(user._id),
        actorName:user.name,
        actorDepartment:user.department,
        message,
        createdAt,
    };
}
