import User from './models/User.js';
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import Session from './models/session.js';
import Post from './models/post.js';
import Comment from './models/comments.js';

const app = express();

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(cookieParser());

const cookieOptions = { httpOnly: true, sameSite: 'lax' };


function toPublicUser(User){
    return{
        id: String(User._id),
        name:User.name,
        email:User.email,
        role:User.role,
        department: User.department,
        title:User.title,
        bio:User.bio,
        status:User.status,
        lastLoginAt:User.lastLoginAt,
        lastActiveAt:User.lastActiveAt,
        totalLoginSeconds:User.totalLoginSeconds
    };


    }

    function toPublicPost(post,meId,commentsCount=0){
        const author = post.authorId;
        const likedBy=post.likedBy || [];

        return{
            id:String(post._id),
            authorId:String(author._id),
            author:{
                id:String(author._id),
                name:author.name,
                role:author.role,
                department:author.department,
            },
            text:post.text,
            imageUrl:post.imageUrl||'',
            topic:post.topic,

            likesCount:post.likedBy.length,
            likedByMe:post.likedBy.some((id)=>String(id)===String(meId)),
            commentsCount,
            sharesCount:post.sharesCount||0,
            createdAt:post.createdAt,
            updatedAt:post.updatedAt &&
                      post.createdAt &&
                      post.updatedAt.getTime()!==post.createdAt.getTime()?post.updatedAt:null,
        };
    }

    function toPublicComment(comment){
        const author = comment.authorId;
         
       const isEdited= comment.updatedAt &&
                       comment.createdAt &&
                       comment.updatedAt.getTime()!== comment.createdAt.getTime();

        return{
            id:String(comment._id),
            postId:String(comment.postId),
            authorId:String(author._id),
            author:{
                id:String(author._id),
                name:author.name,
                department:author.department,
            },
            text:comment.text,
            createdAt:comment.createdAt,
            updatedAt: isEdited ? comment.updatedAt : null,      
          };
    }

    const DAY = 24 * 60 * 60 * 1000;

    function startOfDay(date){
        return new Date(Date.UTC(date.getUTCfullYear(),date.getUTCMonth(),date.getUTCDate()));
    }

    function percentageChange(oldValue,newValue){
        if(previous===0)return current>0?100:0;
        return Math.round(((current-previous)/previous)*1000)/10;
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
        return d.toLocaleDateString('en-US', options);
    }



    function makeBuckets(period,startDate,endDate){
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
            while(cursor<=end && bucket.length<120){
                const next = nextBucket(cursor,period);
                buckets.push({start:cursor, end:next, label:bucketLabel(cursor,period),isoDate: cursor.toISOString()});
                cursor=next;
            }
            return buckets;
        }



        function countByBucket(buckets,dates){
            const counts = buckets.map(()=>0);
            for(const d of dates){
                const i = buckets.findIndex((b)=>d>=b.start && d<b.end);
                if(i!== -1)counts[i]+1;
            }
            return counts;  
        }

function toActivity(id,type,user,message,createdAt){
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

app.get('/api/dashboard/activity',requireAuth,async(req,res)=>{
        try{
            const period =['daily','weekly','monthly'].includes(req.query.period)?req.query.period:'daily';
            const buckets = makeBuckets(period,req.query.startDate,req.query.endDate);
            if(buckets.length===0){
                return res.status(400).json({message:'Invalid startDate or endDate.',code:'VALIDATION_ERROR'});
            }
        }



        app.get('/api/dashboard/stats',requireAuth,async(req,res)=>{
            try{
                const now = new Date();
                const todayStart = startOfDay(now);
                const yesterdayStart =new Date(todayStart.getTime()-DAY);
                const weekAgo = new Date(now.getTime()-7*DAY)
                const fifteenMinAgo = new Date(now.getTime()-15 * 60 *1000);

                const totalUsers = await User.countDocuments();
                const usersWeekAgo = await User.countDocuments({createdAt:{$lt:weekAgo}});
                const activeNow = await User.countDocuments({lastActiveAt:{$gte:fifteenMinAgo}});

                const loggedInToday = (await Session.distinct('userId',{loginAt:{$gte:todayStart}})).length;
                const loggedInYesterday =(await Session.distinct('userId',{loginAt:{$gte:yesterdayStart,$lt:todayStart}})).length;
                
                const newToday = await User.countDocuments({createdAt:{$gte:todayStart}});
                const newyestarday= await User.countDocuments({createdAt:{$gte:yestardayStart,$lt:todayStart}});

                const totalposts = await Post.countDocuments();
                const postsWeekAgo = await Post.countDocuments({createdAt:{$lt:weekAgo}});
                const totalComments = await Comment.countDocuments();
                const commentsWeekAgo = await Comment.countDocuments({createdAt:{$lt:weekAgo}});

                const recentSessions = await (await Session.find()).toSorted({loginAt:-1}).limit(200);
                const totalSeconds=recentSessions.reduce((sum,s)=>sum+((s.endedAt|| now)-s.loginAt)/1000,0);
                const avgSeconds =recentSessions.length?Math.round(totalSeconds/recentSessions.length):0;

                const activeSessions = await Session.countDocuments({endedAt:null});

                res.json({
                    totalUsers:{value: totalUsers, changePercent:percentChange(totalUsers,usersWeekAgo),description:'REG workspace users'},
                    curretlyActive:{value:activeNow,changePerceent:0,desciption:'Users active in 15 mins'},
                    loggedInToday:{value:loggedInToday,changePercent: percentageChange(loggedInToday,loggedInYesterday),description:'Unique sign}'},
                    newUsersToday: { value: newToday, changePercent: percentChange(newToday, newYesterday), description: 'New accounts created today' },
                    totalPosts: { value: totalPosts, changePercent: percentChange(totalPosts, postsWeekAgo), description: 'Published updates in the feed' },
                    totalComments: { value: totalComments, changePercent: percentChange(totalComments, commentsWeekAgo), description: 'Replies across team discussions' },
                    averageSessionDuration: { valueSeconds: averageSeconds, changePercent: 0, description: 'Mean duration per active session' },
                    activeSessions: { value: activeSessions, changePercent: 0, description: 'Open authenticated browser sessions' },
                });

            }catch(err){
                console.error(err);
                res.status(500).json({message:'Something went wrong on the server.',code:'SERVER_ERROR'});
            }
        });

        app.get('/api/dashboard/reg',requireAuth,async(req,res)=>{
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
                        series:buckets.map((b,i)=>({label:n.label,isoDate:b.isoDate,registrations:counts[i]})),
                    });
                }catch(err){
                    console.error(err);
                    res.status(500).json({message:'Something went wrong on the server.',code:'SERVER_ERROR'});
                }
            });








    app.post('/api/posts',requireAuth,async(req,res)=>{
        try{
            const{text,topic}=req.body;

            if(!text||!text.trim()){
                return res.status(400).json({
                    message:'post text required',
                    code:'Validation_ERROR',
                    fieldErrors:{text:'Post text is required.'},
                });
            }

            const post = await Post.create({
                authorId:req.user._id,
                text:text.trim(),
                topic:topic||'General'
            });
            await post.populate('authorId');

            res.status(401).json({post:toPublicPost(post,req.user._id)});
        }catch(err){
            console.error(err);
            res.status(500).json({message:'Something went wrong on the server.',
                code:'SERVER_ERROR'});
        }
    });

    app.get('/api/posts',requireAuth,async(req,res)=>{
        try{
            const page = parseInt(req.query.page) || 1;
            const limit =parseInt(req.query.limit)|| 10;
            const filterName = req.query.filter||'all';

            const filter ={};
            if(filterName==='mine') filter.authorId=req.user._id;
            if(filterName==='recent'){
                filter.createdAt={$gte:new Date(Date.now()-7 * 24 * 60 * 60 * 1000)}
            } 
            if(req.query.topic) filter.topic=req.query.topic;

            const total = await Post.countDocuments(filter);
            const posts = await Post.find(filter)
                          .sort({createdAt:-1})
                          .skip((page-1)*limit)
                          .limit(limit)
                          .populate('authorId');
                                  
                          const counts = await Promise.all(posts.map((p)=>Comment.countDocuments({posts:p.id})));
                          const totalPages = Math.ceil(total/limit);
                          res.json({
                            posts: posts.map((p,i)=> toPublicPost(p,req.user._id,counts[i])),
                            pagination:{page,limit,total,totalPages,hasNext:page<totalPages, hasPrev:page>1},
                          });
                        }catch(err){
                            console.error(err);
                            res.status(500).json({message:'somehing went wrong',code:'SERVER_ERROR'});
        }
    });


    app.post('/api/auth/register',async(req,res)=>{
        try{
            const{name,email,password}=req.body;

            if(!name||!email||!password){
                return res.status(400).json({
                    message:'Name,email and password are required.',
                    code:'VALIDATION_ERROR',
                });
            }

            const normalizedEmail = email.trim().toLowerCase();
            const existing = await User.findOne({
                email:normalizedEmail
            });

            if(existing){
                return res.status(409).json({
                    message:'An account with this eamil already taken',
                    code:'EMAIL_TAKEN',
                    fieldErrors:{email:'This email is already registered.'},
                });
            }
             const hash = await bcrypt.hash(password,10);

             const user= await User.create({name,email:normalizedEmail, password:hash});

             res.status(201).json({
                message:'Account created successfullly.',
                user: toPublicUser(user),
             });

        }
        catch(err){
            console.error(err);
            res.status(500).json({message:'Something went wrong.',code:'SERVER_ERROR'});
        }
    });



    app.post('/api/auth/login',async(req,res)=>{
        try{
            const{email,password}=req.body;

            if(!email||!password){
                return res.status(400).json({
                    message:'Email and password are required.',
                    code: 'VALIDATION_ERROR',
                });
            
            }
            const normalizedEmail = email.trim().toLowerCase();

            const user = await User.findOne({ email:normalizedEmail});

            const passwordMatches = user ? await bcrypt.compare(password,user.password):false;

        if(!passwordMatches){
            return res.status(401).json({
                message: 'Invalid email or password.',
                code: 'INVALID_CREDENTIALS',
            });
        }

        const now = new Date();

        user.status='online';
        user.lastLoginAt = now;
        user.lastActiveAt = now;

        await user.save();

        await Session.create({
            userId:user.id,
            loginAt:now,
            lastActiveAt:now
        });

        const token = jwt.sign({id:String(user._id)},
    process.env.JWT_SECRET,{expiresIn:'7d'}
);

res.cookie('token',token,{
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 1000
});

        res.json({message:'Signed in successfully.', user: toPublicUser(user)});
        }catch(err){
        res.status(500).json({message:'Something went wrong on the server.', code: 'SERVER_ERROR'});
    }
    });


    async function requireAuth(req,res,next){
        try{
            const token = req.cookies.token;

            if(!token){
                return res.status(401).json({message:'Not authenticated.',code: 'UNAUTHENTICATED'});
            }
            const payload = jwt.verify(token, process.env.JWT_SECRET);
            const now = new Date();
            const  user = await User.findById(payload.id,{lastActiveAt:now},{new:true});
            if(User)await Session.updateMany({userId:user._id,endedAt:null},{lastActiveAt:now});
            if(!user){
                return res.status(401).json({message:'Session user not found.',code:'UNAUTHENTICATED'});
            }
            req.user = user;
            next();
        }
        catch(err){
            return res.status(401).json({message:'Your session has expired.Please sign in again.',code:'TOKEN_INVALID'});
        }

    }

    app.get('/api/auth/me',requireAuth,(req,res)=>{
        res.json({user: toPublicUser(req.user)});
    });


    app.post('/api/auth/logout',async(req,res)=>{
        try{
            const token = req.cookies.token;
            if(token){
                const payload = jwt.verify(token,process.env.JWT_SECRET);
                const now = new Date();

                const openSessions = await Session.find({ userId:payload.id, endedAt:null});
                let seconds = 0;
                for(const s of openSessions){
                    seconds+=Math.round((now -s.loginAt)/1000);
                }

                await Session.updateMany({ userId: payload.id,endedAt: null},{endedAt:now});
                await User.findByIdAndUpdate(payload.id,{
                    status:'offline',
                    lastActiveAt:now,
                    $inc:{totalLoginSeconds:seconds},
                });                 

                }
            }catch(err){

        }
        res.clearCookie('token',cookieOptions);
        res.json({message:'Signed out successfully.'});
    });

   app.get('/api/posts/:id/comments', requireAuth, async (req, res) => {
    try {
       
        const { id } = req.params;

        if (
            !mongoose.isValidObjectId(id) ||
            !(await Post.exists({ _id: id }))
        ) {
            return res.status(404).json({
                message: 'Post not found.',
                code: 'NOT_FOUND'
            });
        }

        const comments = await Comment.find({ postId: id })

            .sort({ createdAt: 1 })

            .populate('authorId');

        res.json({
            comments: comments.map(toPublicComment)
        });

    } catch (err) {
        console.error('Get comments error:', err);

        return res.status(500).json({
            message: 'Something went wrong.',
            code: 'SERVER_ERROR'
        });
    }
});

    app.post('/api/posts/:id/comments', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;

        if (
            !mongoose.isValidObjectId(id) ||
            !(await Post.exists({ _id: id }))
        ) {
            return res.status(404).json({
                message: 'Post not found.',
                code: 'NOT_FOUND'
            });
        }

        const { text } = req.body;

        if (typeof text !== 'string' || !text.trim()) {
            return res.status(400).json({
                message: 'Comment text is required.',
                code: 'VALIDATION_ERROR',
                fieldErrors: {
                    text: 'Comment text is required.'
                }
            });
        }

        const comment = await Comment.create({
            postId: id,
            authorId: req.user._id,
            text: text.trim()
        });

        await comment.populate('authorId');

        const commentsCount = await Comment.countDocuments({
            postId: id
        });

        return res.status(201).json({
            comment: toPublicComment(comment),
            commentsCount
        });

    } catch (err) {
        console.error('Create comment error:', err);

        return res.status(500).json({
            message: 'Something went wrong.',
            code: 'SERVER_ERROR'
        });
    }
});




app.get('/api/test-user', async(req,res)=>{
    const user = await User.create({
        name:'Test user',
        email:'test@kintra.io',
        password:'not-a-real-hash',
    });
    res.json(user);
});

app.get('/api/hello',(req,res)=>{
    res.json({message:kintra});
});

await mongoose.connect(process.env.MONGO_URI);
     console.log("MongoDB connected");


app.listen(5000,()=>{
    console.log('Api running on http://localhost:5000');
});