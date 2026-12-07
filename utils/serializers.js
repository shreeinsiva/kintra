export function toPublicUser(User){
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

export function toPublicComment(comment){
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

export function toPublicNotification(n) {
  return {
    id: String(n._id),
    type: n.type,
    actorName: n.actorName,
    message: n.message,
    read: n.read,
    createdAt: n.createdAt,
    link: n.link,
  };
}

export function snippet(text, maxLength = 48) {
  if (typeof text !== 'string') return '';
  const trimmed = text.trim();
  return trimmed.length > maxLength
    ? `${trimmed.slice(0, maxLength - 3)}...`
    : trimmed;
}

export function toPublicPost(post, meId, commentsCount = 0) {
  const author = post.authorId;

  return {
    id: String(post._id),
    authorId: String(author._id),
    author: {
      id: String(author._id),
      name: author.name,
      role: author.role,
      department: author.department,
    },
    text: post.text,
    imageUrl: post.imageUrl || '',
    topic: post.topic,
    likesCount: post.likedBy?.length || 0,
    likedByMe: post.likedBy?.some((id) => String(id) === String(meId)) || false,
    commentsCount,
    sharesCount: post.sharesCount || 0,
    createdAt: post.createdAt,
    updatedAt:
      post.updatedAt &&
      post.createdAt &&
      post.updatedAt.getTime() !== post.createdAt.getTime()
        ? post.updatedAt
        : null,
  };
}