// Temporary clean tiers endpoint to fix JSON parsing issue
import { Request, Response } from 'express';

export const handleTiersRequest = async (req: Request, res: Response) => {
  console.log('Clean tiers endpoint called');
  
  const tiers = [
    {
      id: 1,
      planId: 1,
      tierName: 'Free',
      tierLevel: 1,
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      planId: 2,
      tierName: 'Starter',
      tierLevel: 2,
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 3,
      planId: 3,
      tierName: 'Premium',
      tierLevel: 3,
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 4,
      planId: 4,
      tierName: 'Enterprise',
      tierLevel: 4,
      isActive: true,
      createdAt: new Date().toISOString()
    }
  ];

  console.log('Returning tiers:', tiers.length);
  res.setHeader('Content-Type', 'application/json');
  res.json({ tiers });
};