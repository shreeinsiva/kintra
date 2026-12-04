import mongoose from "mongoose";

const userSchema = new mongoose.Schema({

    name: { type: String, required: true,trim: true },
    email:{ type: String, required:true, unique:true,trim: true,lowercase:true},
    password:{ type: String,required:true },
    role:{type:String,enum:['Admin','Manager','Employee'],default:'Employee'},
    department:{type:String,default:'IT'},
    title :{type:String, default:'Team member'},
    bio:{type:String, default:''},
    status :{type:String,enum:['online','offline'],default:'offline'},
    lastLoginAt:{type:Date,default:null},
    lastActiveAt:{type:Date,default:null},
    totalLoginSeconds:{type:Number,default:0}
},
{timestamps:true}
);

export default mongoose.model('User',userSchema);