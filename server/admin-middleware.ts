import { Request, Response, NextFunction } from 'express';
import { storage } from './storage';
import type { User } from '../shared/schema';

export interface AdminRequest extends Request {
  user?: User;
}

// Middleware to check if user is authenticated and is an admin
export const requireAdmin = async (req: AdminRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (user.role !== 'admin' && user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    // Update last login time for admin users
    await storage.updateUserLastLogin(user.id);

    req.user = user;
    next();
  } catch (error) {
    console.error('Admin authentication error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Middleware to check if user is a super admin
export const requireSuperAdmin = async (req: AdminRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Super admin access required' });
    }

    // Update last login time for super admin users
    await storage.updateUserLastLogin(user.id);

    req.user = user;
    next();
  } catch (error) {
    console.error('Super admin authentication error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Helper function to check if user has admin privileges
export const isAdmin = (user: User): boolean => {
  return user.role === 'admin' || user.role === 'super_admin';
};

// Helper function to check if user has super admin privileges
export const isSuperAdmin = (user: User): boolean => {
  return user.role === 'super_admin';
};