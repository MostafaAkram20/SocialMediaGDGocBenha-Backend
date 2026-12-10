import mongoose from "mongoose";
import { accessRole_enum, gender_enum } from "../../utils/enums/user.enum.js";


const userSchema = mongoose.Schema(
    {
        name:{
            type:String,
            required:true,
            trim:true
        },
        email:{
            type:String,
            required:true,
            trim:true,
            unique:true
        },
        phone:{
            type:String,
            required:true,
            trim:true
        },
        password:{
            type:String,
            required:true,
        },
        gender:{
            type:String,
            required:true,
            enum:Object.values(gender_enum)
        },
        role:{
            type:String,
            required:true,
            enum:Object.values(accessRole_enum),
            default:accessRole_enum.user
        },
        DOB:Date,
        confirmEmail:Date,
        profileImage:String
    },{
        timestamps:true,
        collection:"GDG_users"
    }
)

const UserModel = mongoose.models.User || mongoose.model('User', userSchema )
export default UserModel