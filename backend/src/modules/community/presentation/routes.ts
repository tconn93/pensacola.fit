/**
 * Community Group routes.
 * POST   /api/groups                  — coach creates a community group
 * GET    /api/groups                  — list groups for the user's gym
 * GET    /api/groups/:id              — group detail with member count
 * POST   /api/groups/:id/join         — client joins a group
 * POST   /api/groups/:id/leave        — client leaves
 * POST   /api/groups/:id/posts        — create a post
 * GET    /api/groups/:id/posts        — list posts with pagination
 * DELETE /api/groups/:id/posts/:postId — delete a post (owner or coach)
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { createGroupSchema, createPostSchema, postsQuerySchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

// ─── GROUPS ──────────────────────────────────────

router.post('/groups', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: createGroupSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, ownedGymId: true, gymId: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const gymId = user.ownedGymId || user.gymId;
    if (!gymId) return res.status(400).json({ error: 'Coach not associated with a gym' });

    const group = await prisma.communityGroup.create({
      data: {
        gymId,
        name: req.body.name,
        description: req.body.description,
        isPrivate: req.body.isPrivate,
        createdBy: user.id,
      },
      include: {
        _count: { select: { members: true, posts: true } },
        creator: { select: { id: true, email: true, profile: true } },
      },
    });

    res.status(201).json(group);
  } catch (error) {
    next(error);
  }
});

router.get('/groups', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, gymId: true, ownedGymId: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const gymId = user.gymId || user.ownedGymId;
    if (!gymId) return res.json([]);

    const groups = await prisma.communityGroup.findMany({
      where: { gymId },
      include: {
        _count: { select: { members: true, posts: true } },
        creator: { select: { id: true, email: true, profile: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(groups);
  } catch (error) {
    next(error);
  }
});

router.get('/groups/:id', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const group = await prisma.communityGroup.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: { members: true, posts: true } },
        creator: { select: { id: true, email: true, profile: true } },
        gym: { select: { id: true, name: true } },
      },
    });
    if (!group) return res.status(404).json({ error: 'Group not found' });

    res.json(group);
  } catch (error) {
    next(error);
  }
});

// ─── MEMBERSHIP ──────────────────────────────────

router.post('/groups/:id/join', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const membership = await prisma.groupMember.create({
      data: {
        groupId: req.params.id,
        userId: user.id,
      },
      include: { user: { select: { id: true, email: true, profile: true } } },
    });

    res.status(201).json(membership);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Already a member of this group' });
    }
    next(error);
  }
});

router.post('/groups/:id/leave', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    await prisma.groupMember.deleteMany({
      where: { groupId: req.params.id, userId: user.id },
    });

    res.json({ message: 'Left group' });
  } catch (error) {
    next(error);
  }
});

// ─── POSTS ───────────────────────────────────────

router.post('/groups/:id/posts', authMiddleware, validate({ body: createPostSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Verify membership
    const member = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: req.params.id, userId: user.id } },
    });
    if (!member) return res.status(403).json({ error: 'Must be a member to post' });

    const post = await prisma.groupPost.create({
      data: {
        groupId: req.params.id,
        authorId: user.id,
        content: req.body.content,
        mediaUrls: req.body.mediaUrls,
      },
      include: {
        author: { select: { id: true, email: true, profile: true } },
      },
    });

    res.status(201).json(post);
  } catch (error) {
    next(error);
  }
});

router.get('/groups/:id/posts', authMiddleware, validate({ query: postsQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { cursor, limit } = req.query as any;

    const posts = await prisma.groupPost.findMany({
      where: { groupId: req.params.id },
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, email: true, profile: true } },
      },
    });

    const nextCursor = posts.length === limit ? posts[posts.length - 1]?.id : null;
    res.json({ data: posts, nextCursor });
  } catch (error) {
    next(error);
  }
});

router.delete('/groups/:id/posts/:postId', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const post = await prisma.groupPost.findUnique({ where: { id: req.params.postId } });
    if (!post) return res.status(404).json({ error: 'Post not found' });

    // Only author or coach can delete
    if (post.authorId !== user.id && user.role !== 'COACH' && user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to delete this post' });
    }

    await prisma.groupPost.delete({ where: { id: req.params.postId } });
    res.json({ message: 'Post deleted' });
  } catch (error) {
    next(error);
  }
});

export default router;
