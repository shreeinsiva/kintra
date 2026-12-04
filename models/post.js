import mongoose from "mongoose";

const postSchema = new mongoose.Schema({
    authorId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
    text:{type:String,required:true,trim:true,maxlength:2000},
    topic:{type:String,default:'General'},
    imageUrl:{type:String,default:''},
    likedBy:[{type:mongoose.Schema.Types.ObjectId,ref:'User'}],
    sharesCount:{type:Number,default:0}
},
{timestamps:true}
);

export default mongoose.model('Post',postSchema);