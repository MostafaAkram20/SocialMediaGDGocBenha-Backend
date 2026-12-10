import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
    {
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "post owner (createdBy) is required"],
        },
        images: {
            type: [{
                type: String,
                trim: true,
                maxlength: 10,
            }],
        },
        caption: {
            type: String,
            trim: true,
            maxlength: [2000, "caption must not exceed 2000 characters"],
            default: "",
        },
        likesCounts: {
            type: Number,
            default: 0,
            min: [0, "likesCounts can not be negative"],
            validate: {
                validator: Number.isInteger,
                message: "likesCounts must be an integer",
            },
        },
        comments: {
            type: [{
                type: String,
                trim: true,
                minlength: [1, "comment must not be empty"],
                maxlength: [500, "comment must not exceed 500 characters"],
            }],
            default: [],
        },
    },
    {
        timestamps: true,
        collection: "GDG_posts",
    }
)

const PostModel = mongoose.models.Post || mongoose.model("Post", postSchema)
export default PostModel
