import { Router } from 'express';
import User from '../models/User.js';
import Session from '../models/session.js';
import Post from '../models/post.js';
import Comment from '../models/comments.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  DAY,
  startOfDay,
  percentChange as percentageChange,
  makeBuckets,
  countByBucket,
  toActivity,
} from '../utils/dashboardHelpers.js';

const router = Router();

router.get('/activity',requireAuth,async(req,res)=>{
        try{
            const period =['daily','weekly','monthly'].includes(req.query.period)?req.query.period:'daily';
            const buckets = makeBuckets(period,req.query.startDate,req.query.endDate);
            if(buckets.length===0){
                return res.status(400).json({message:'Invalid startDate or endDate.',code:'VALIDATION_ERROR'});
            }

            const range = {$gte:buckets[0].start,$lt:buckets[buckets.length-1].end};
            const sessions = await Session.find({loginAt:range}).select('userId loginAt');
            const comments = await Comment.find({createdAt:range}).select('createdAt');
            const likesCounts = buckets.map(() => 0);
            const logins = countByBucket(buckets,sessions.map((s)=>s.loginAt));
            const commentsCount = countByBucket(buckets,comments.map((c)=>c.createdAt));
            const activeUsers = buckets.map(
                (b)=>new Set(
                    sessions.filter((s)=>s.loginAt>=b.start && s.loginAt<b.end).map((s)=>String(s.userId))

                ).size
            );
            const series = buckets.map((b,i)=>({
                label:b.label,
                isoDate:b.isoDate,
                activeUsers:activeUsers[i],
                logins:logins[i],   
                likes:likesCounts[i],
                comments:commentsCount[i],
            }));

            const events = [];

            const latestPosts = await Post.find().sort({createdAt:-1}).limit(5).populate('authorId');
            for(const p of latestPosts){
                if(p.authorId){
                    events.push(toActivity(p._id,'post',p.authorId,`Posted in ${p.topic}`,p.createdAt));
                }
            }

            const latestComments = await Comment.find().sort({createdAt:-1}).limit(5).populate('authorId');
            for(const c of latestComments){
                if(c.authorId){
                    events.push(toActivity(c._id,'comment',c.authorId,`Commented on a post`,c.createdAt));
                }
            }

            const latestLogins = await Session.find().sort({loginAt:-1}).limit(5).populate('userId');
            for(const s of latestLogins){
                if(s.userId){
                    events.push(toActivity(s._id,'login',s.userId,`Logged in`,s.loginAt));
                }
            }
            const latestUsers = await User.find().sort({createdAt:-1}).limit(5);
            for(const u of latestUsers){
                events.push(toActivity(u._id,'user',u,`Joined the workspace`,u.createdAt));
            }


            events.sort((a,b)=>b.createdAt-a.createdAt);

            res.json({period,series, recentActivity:events.slice(0,10)});
        
        }catch(err){
            console.error(err);
            res.status(500).json({message:'Something went wrong on the server.',code:'SERVER_ERROR'});
            }
        });

router.get('/stats', requireAuth, async (req, res) => {
    try {
        const now = new Date();

        const todayStart = startOfDay(now);
        const yesterdayStart = new Date(todayStart.getTime() - DAY);
        const weekAgo = new Date(now.getTime() - 7 * DAY);
        const fifteenMinAgo = new Date(now.getTime() - 15 * 60 * 1000);

        // 1. Total registered users
        const totalUsers = await User.countDocuments();

        const usersWeekAgo = await User.countDocuments({
            createdAt: { $lt: weekAgo }
        });

        // 2. Users active in the last 15 minutes
        const activeNow = await User.countDocuments({
            lastActiveAt: { $gte: fifteenMinAgo }
        });

        // 3. Unique users who logged in today and yesterday
        const loggedInToday = (
            await Session.distinct('userId', {
                loginAt: { $gte: todayStart }
            })
        ).length;

        const loggedInYesterday = (
            await Session.distinct('userId', {
                loginAt: {
                    $gte: yesterdayStart,
                    $lt: todayStart
                }
            })
        ).length;

        // 4. New registrations today and yesterday
        const newToday = await User.countDocuments({
            createdAt: { $gte: todayStart }
        });

        const newYesterday = await User.countDocuments({
            createdAt: {
                $gte: yesterdayStart,
                $lt: todayStart
            }
        });

        // 5. Posts and comments
        const totalPosts = await Post.countDocuments();
        const postsWeekAgo = await Post.countDocuments({
            createdAt: { $lt: weekAgo }
        });

        const totalComments = await Comment.countDocuments();
        const commentsWeekAgo = await Comment.countDocuments({
            createdAt: { $lt: weekAgo }
        });

        // 6. Get the 200 most recent sessions
        const recentSessions = await Session.find()
            .sort({ loginAt: -1 })
            .limit(200);

        // 7. Calculate average session duration
        const totalSeconds = recentSessions.reduce((sum, session) => {
            const endTime = session.endedAt || now;

            return sum + Math.max(
                0,
                (endTime - session.loginAt) / 1000
            );
        }, 0);

        const averageSeconds = recentSessions.length
            ? Math.round(totalSeconds / recentSessions.length)
            : 0;

        // 8. Count currently open sessions
        const activeSessions = await Session.countDocuments({
            endedAt: null
        });

        return res.json({
            totalUsers: {
                value: totalUsers,
                changePercent: percentageChange(usersWeekAgo, totalUsers),
                description: 'Registered workspace users'
            },

            currentlyActive: {
                value: activeNow,
                changePercent: 0,
                description: 'Users active in the last 15 minutes'
            },

            loggedInToday: {
                value: loggedInToday,
                changePercent: percentageChange(loggedInYesterday, loggedInToday),
                description: 'Unique users who logged in today'
            },

            newUsersToday: {
                value: newToday,
                changePercent: percentageChange(newYesterday, newToday),
                description: 'New accounts created today'
            },

            totalPosts: {
                value: totalPosts,
                changePercent: percentageChange(postsWeekAgo, totalPosts),
                description: 'Published posts'
            },

            totalComments: {
                value: totalComments,
                changePercent: percentageChange(commentsWeekAgo, totalComments),
                description: 'Comments on posts'
            },

            averageSessionDuration: {
                valueSeconds: averageSeconds,
                changePercent: 0,
                description: 'Average duration of the 200 most recent sessions'
            },

            activeSessions: {
                value: activeSessions,
                changePercent: 0,
                description: 'Open authenticated sessions'
            }
        });

    } catch (err) {
        console.error('Dashboard stats error:', err);

        return res.status(500).json({
            message: 'Something went wrong on the server.',
            code: 'SERVER_ERROR'
        });
    }
});

router.get('/sessions', requireAuth, async (req, res) => {
    try {
        // 1. Read the requested status
        const status = ['online', 'offline'].includes(req.query.status)
            ? req.query.status
            : 'all';

        const filter = status === 'all' ? {} : { status };

        // 2. Find users, newest login first
        const users = await User.find(filter)
            .sort({ lastLoginAt: -1 })
            .limit(100);

        // 3. Find their sessions, newest session first
        const sessions = await Session.find({
            userId: { $in: users.map((u) => u._id) }
        }).sort({ loginAt: -1 });

        // 4. Store the latest session for each user
        const latest = {};

        for (const s of sessions) {
            const key = String(s.userId);

            if (!latest[key]) {
                latest[key] = s;
            }
        }

        // 5. Prepare the response rows
        const now = new Date();

        const rows = [];

        for (const u of users) {
            const key = String(u._id);
            const s = latest[key];

            if (!s) continue;

            const endTime = s.endedAt || now;

            const durationSeconds = Math.max(
                0,
                Math.floor((endTime - s.loginAt) / 1000)
            );

            const hours = Math.floor(durationSeconds / 3600);
            const minutes = Math.floor((durationSeconds % 3600) / 60);

            const summary = s.endedAt
                ? `Session lasted ${hours}h ${minutes}m`
                : `Online for ${hours}h ${minutes}m`;

            rows.push({
                id: `sess_${s._id}`,
                userId: String(u._id),
                name: u.name,
                email: u.email,
                role: u.role,
                department: u.department,
                status: u.status,
                loginAt: s.loginAt,
                lastActiveAt: s.lastActiveAt || u.lastActiveAt,
                summary
            });
        }

        // 6. Calculate online and offline user counts
        const online = await User.countDocuments({ status: 'online' });
        const total = await User.countDocuments();

        return res.json({
            sessions: rows,
            summary: {
                online,
                offline: total - online,
                total
            }
        });

    } catch (err) {
        console.error('Dashboard sessions error:', err);

        return res.status(500).json({
            message: 'Something went wrong on the server.',
            code: 'SERVER_ERROR'
        });
    }
});

router.get('/registrations',requireAuth,async(req,res)=>{
                  try{
                    const period = ['daily','weekly','monthly'].includes(req.query.period)?req.query.period:'daily';
                    const buckets = makeBuckets(period,req.query.startDate,req.query.endDate);
                    if(buckets.length===0){
                        return res.status(400).json({message:'Invalid startDate or endDate.',code:'VALIDATION_ERROR'});
                    }
                    const from = buckets[0].start;
                    const to = buckets[buckets.length-1].end;
                    const users = await User.find({createdAt:{$gte:from,$lt:to}}).select('createdAt');
                    const counts = countByBucket(buckets,users.map((u)=>u.createdAt));
                    
                    res.json({
                        period,
                        series:buckets.map((b,i)=>({label:b.label,isoDate:b.isoDate,registrations:counts[i]})),
                    });
                }catch(err){
                    console.error(err);
                    res.status(500).json({message:'Something went wrong on the server.',code:'SERVER_ERROR'});
                }
            });

export default router;