import bcrypt from "bcryptjs";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import sgMail from "@sendgrid/mail";
import { storage } from "./storage";
import { subscriptionService } from "./subscription-service";
import { 
  signupUserSchema, 
  loginUserSchema, 
  verifyCodeSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
  type User 
} from "@shared/schema";

// Initialize SendGrid
sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

// Initialize Google OAuth client
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generateResetToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function sendVerificationEmail(email: string, code: string, name: string): Promise<void> {
  try {
    // Sending verification email (sensitive data not logged)
    
    const msg = {
      to: email,
      from: {
        email: 'info@webuyhomenationwide.com',
        name: 'Try Roy'
      },
      subject: 'Verify Your Try Roy Account',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8fafc;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to Try Roy!</h1>
          </div>
          
          <div style="background: white; padding: 30px; margin-top: 20px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
            <h2 style="color: #2d3748; margin-bottom: 20px;">Hi ${name},</h2>
            
            <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin-bottom: 25px;">
              Thank you for signing up! Please verify your email address using the code below:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <span style="background: #667eea; color: white; padding: 15px 25px; font-size: 24px; font-weight: bold; border-radius: 8px; letter-spacing: 3px; display: inline-block;">
                ${code}
              </span>
            </div>
            
            <p style="color: #718096; font-size: 14px; text-align: center; margin-top: 25px;">
              This code will expire in 10 minutes. If you didn't create an account, you can safely ignore this email.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 20px; color: #a0aec0; font-size: 12px;">
            <p>© 2025 Try Roy. All rights reserved.</p>
          </div>
        </div>
      `
    };

    const result = await sgMail.send(msg);
    // Verification email sent successfully
  } catch (error) {
    console.error('SendGrid email sending error:', error);
    
    // Check if it's a SendGrid-specific error
    if (error && typeof error === 'object' && 'response' in error) {
      const sgError = error as any;
      console.error('SendGrid error details:', {
        statusCode: sgError.response?.statusCode,
        headers: sgError.response?.headers,
        body: sgError.response?.body
      });
    }
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to send verification email: ${errorMessage}`);
  }
}

export async function sendPasswordResetEmail(email: string, code: string, name: string): Promise<void> {
  try {
    // Sending password reset email (sensitive data not logged)
    
    const msg = {
      to: email,
      from: {
        email: 'info@webuyhomenationwide.com',
        name: 'Try Roy'
      },
      subject: 'Reset Your Try Roy Password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8fafc;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Password Reset</h1>
          </div>
          
          <div style="background: white; padding: 30px; margin-top: 20px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
            <h2 style="color: #2d3748; margin-bottom: 20px;">Hi ${name},</h2>
            
            <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin-bottom: 25px;">
              We received a request to reset your password. Please use the code below to reset your password:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <span style="background: #667eea; color: white; padding: 15px 25px; font-size: 24px; font-weight: bold; border-radius: 8px; letter-spacing: 3px; display: inline-block;">
                ${code}
              </span>
            </div>
            
            <p style="color: #718096; font-size: 14px; text-align: center; margin-top: 25px;">
              This code will expire in 10 minutes. If you didn't request a password reset, you can safely ignore this email.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 20px; color: #a0aec0; font-size: 12px;">
            <p>© 2025 Try Roy. All rights reserved.</p>
          </div>
        </div>
      `
    };

    const result = await sgMail.send(msg);
    // Password reset email sent successfully
  } catch (error) {
    console.error('SendGrid password reset email error:', error);
    
    // Check if it's a SendGrid-specific error
    if (error && typeof error === 'object' && 'response' in error) {
      const sgError = error as any;
      console.error('SendGrid error details:', {
        statusCode: sgError.response?.statusCode,
        headers: sgError.response?.headers,
        body: sgError.response?.body
      });
    }
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to send password reset email: ${errorMessage}`);
  }
}

export async function signup(userData: any) {
  // Validate input
  const validatedData = signupUserSchema.parse(userData);
  
  // Check if user already exists
  const existingUser = await storage.getUserByEmail(validatedData.email);
  if (existingUser) {
    throw new Error("User with this email already exists");
  }



  // Hash password
  const hashedPassword = await hashPassword(validatedData.password);
  
  // Generate verification code
  const verificationCode = generateVerificationCode();
  const verificationCodeExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Create user
  const user = await storage.createUser({
    name: validatedData.name,
    email: validatedData.email,
    password: hashedPassword,
    phone: validatedData.phone,
    verificationCode,
    verificationCodeExpiry,
    isEmailVerified: false,
  });

  // Initialize free subscription for new user
  try {
    await subscriptionService.initializeFreeSubscription(user.id);
  } catch (error) {
    console.error('Error initializing free subscription for new user:', error);
    // Don't fail signup if subscription initialization fails
  }

  // Send verification email
  await sendVerificationEmail(validatedData.email, verificationCode, validatedData.name);

  // Return user without password and sensitive data
  const { password, verificationCode: code, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

export async function verifyEmail(data: any) {
  const validatedData = verifyCodeSchema.parse(data);
  
  const user = await storage.getUserByEmail(validatedData.email);
  if (!user) {
    throw new Error("User not found");
  }

  if (user.isEmailVerified) {
    throw new Error("Email is already verified");
  }

  if (!user.verificationCode || !user.verificationCodeExpiry) {
    throw new Error("No verification code found");
  }

  if (new Date() > user.verificationCodeExpiry) {
    throw new Error("Verification code has expired");
  }

  if (user.verificationCode !== validatedData.code) {
    throw new Error("Invalid verification code");
  }

  // Update user as verified
  await storage.updateUser(user.id, {
    isEmailVerified: true,
    verificationCode: null,
    verificationCodeExpiry: null,
  });

  // Return user without password
  const { password, verificationCode, ...userWithoutPassword } = user;
  return { ...userWithoutPassword, isEmailVerified: true };
}

export async function resendVerificationCode(email: string) {
  const user = await storage.getUserByEmail(email);
  if (!user) {
    throw new Error("User not found");
  }

  if (user.isEmailVerified) {
    throw new Error("Email is already verified");
  }

  // Generate new verification code
  const verificationCode = generateVerificationCode();
  const verificationCodeExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Update user with new code
  await storage.updateUser(user.id, {
    verificationCode,
    verificationCodeExpiry,
  });

  // Send verification email
  await sendVerificationEmail(email, verificationCode, user.name);

  return { message: "Verification code sent successfully" };
}

export async function sendVerificationCodeToExistingUser(userId: number) {
  const user = await storage.getUser(userId);
  if (!user) {
    throw new Error("User not found");
  }

  if (user.isEmailVerified) {
    throw new Error("Email is already verified");
  }

  // Generate new verification code
  const verificationCode = generateVerificationCode();
  const verificationCodeExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Update user with new code
  await storage.updateUser(user.id, {
    verificationCode,
    verificationCodeExpiry,
  });

  // Send verification email
  await sendVerificationEmail(user.email, verificationCode, user.name);

  return { message: "Verification code sent to your email" };
}

export async function login(credentials: any) {
  // Validate input
  const validatedCredentials = loginUserSchema.parse(credentials);
  
  // Get user by email
  const user = await storage.getUserByEmail(validatedCredentials.email);
  if (!user) {
    throw new Error("No account found with this email address. Please sign up first or check your email.");
  }

  // Check if password exists (Google users might not have password)
  if (!user.password) {
    throw new Error("Please sign in with Google or reset your password");
  }

  // Verify password
  const isValidPassword = await verifyPassword(validatedCredentials.password, user.password);
  if (!isValidPassword) {
    throw new Error("Invalid email or password");
  }

  // Check if email is verified
  if (!user.isEmailVerified) {
    throw new Error("Please verify your email before signing in");
  }

  // Return user without password
  const { password, verificationCode, resetPasswordToken, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

export async function googleAuth(data: any) {
  const validatedData = googleAuthSchema.parse(data);
  
  try {
    console.log('Google OAuth: Processing token...');
    let payload;
    
    // Try to parse as mock token first (for OAuth popup flow)
    try {
      const decoded = Buffer.from(validatedData.idToken, 'base64').toString('utf-8');
      const mockPayload = JSON.parse(decoded);
      
      // Validate it's a valid mock token structure
      if (mockPayload.email && mockPayload.sub && mockPayload.name) {
        console.log('Google OAuth: Using mock token from OAuth flow');
        payload = mockPayload;
      } else {
        throw new Error('Invalid mock token structure');
      }
    } catch (parseError) {
      // If parsing fails, try to verify as real Google ID token
      console.log('Google OAuth: Verifying real Google ID token');
      
      const ticket = await googleClient.verifyIdToken({
        idToken: validatedData.idToken,
        audience: process.env.VITE_GOOGLE_CLIENT_ID, // Use the frontend client ID
      });
      
      payload = ticket.getPayload();
      if (!payload) {
        throw new Error("Invalid Google token");
      }
    }

    const { sub: googleId, email, name, picture } = payload;
    if (!email || !name) {
      throw new Error("Missing required Google profile information");
    }

    console.log('Google OAuth: Processing user data for email:', email);

    // Check if user exists
    let user = await storage.getUserByEmail(email);
    
    if (user) {
      // User exists, update Google ID if not set
      if (!user.googleId) {
        await storage.updateUser(user.id, { 
          googleId,
          avatar: picture,
          isEmailVerified: true 
        });
        user = { ...user, googleId, avatar: picture, isEmailVerified: true };
      }
    } else {
      // Create new user
      user = await storage.createUser({
        name,
        email,
        googleId,
        avatar: picture,
        isEmailVerified: true,
      });
    }

    console.log('Google OAuth: Authentication successful for user:', user.id);

    // Return user without sensitive data
    const { password, verificationCode, resetPasswordToken, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } catch (error) {
    console.error("Google auth error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Google authentication failed: ${errorMessage}`);
  }
}

export async function forgotPassword(data: any) {
  const validatedData = forgotPasswordSchema.parse(data);
  
  const user = await storage.getUserByEmail(validatedData.email);
  if (!user) {
    // Don't reveal if user exists for security
    return { message: "If an account exists, a password reset code has been sent" };
  }

  // Generate 6-digit reset code
  const resetCode = generateVerificationCode();
  const resetCodeExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Update user with reset code
  await storage.updateUser(user.id, {
    resetPasswordToken: resetCode, // Reusing existing field for the 6-digit code
    resetPasswordExpiry: resetCodeExpiry,
  });

  // Send reset email with code
  await sendPasswordResetEmail(validatedData.email, resetCode, user.name);

  return { message: "If an account exists, a password reset code has been sent" };
}

export async function resetPassword(data: any) {
  const validatedData = resetPasswordSchema.parse(data);
  
  const user = await storage.getUserByResetToken(validatedData.token);
  if (!user) {
    throw new Error("Invalid or expired reset code");
  }

  if (!user.resetPasswordExpiry || new Date() > user.resetPasswordExpiry) {
    throw new Error("Reset code has expired");
  }

  // Hash new password
  const hashedPassword = await hashPassword(validatedData.password);

  // Update user with new password and clear reset code
  await storage.updateUser(user.id, {
    password: hashedPassword,
    resetPasswordToken: null,
    resetPasswordExpiry: null,
  });

  // Return user without sensitive data
  const { password, verificationCode, resetPasswordToken, ...userWithoutPassword } = user;
  return userWithoutPassword;
}