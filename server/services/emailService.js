import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

// Load env vars in this module too
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

// Create transporter based on environment
const createTransporter = () => {
  console.log('Creating email transporter...');
  console.log('SMTP_HOST:', process.env.SMTP_HOST);
  console.log('SMTP_USER:', process.env.SMTP_USER);
  console.log('SMTP_PASS:', process.env.SMTP_PASS ? '***set***' : 'not set');
  
  // Always use real SMTP configuration when available
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_PASS !== 'your_app_password_here') {
    // Real SMTP configuration for Gmail
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    
    // Verify connection
    transporter.verify((error, success) => {
      if (error) {
        console.log('SMTP Connection Error:', error.message);
      } else {
        console.log('SMTP Server is ready to take our messages');
      }
    });
    
    return transporter;
  }
  
  // Fallback: console logging only
  console.log('WARNING: No valid SMTP credentials found. Emails will be logged to console only.');
  console.log('NOTE: For Gmail, you need an App Password, not your regular password.');
  return {
    sendMail: async (options) => {
      console.log('===== EMAIL SENT (Development Mode) =====');
      console.log('To:', options.to);
      console.log('Subject:', options.subject);
      console.log('Reset Link:', options.text);
      console.log('=========================================');
      return { messageId: 'dev-' + Date.now() };
    },
  };
};

const transporter = createTransporter();

// Send password reset email
export const sendPasswordResetEmail = async (email, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}&email=${email}`;
  
  const mailOptions = {
    from: process.env.SMTP_FROM || '"DocVault Support" <support@docvault.com>',
    to: email,
    subject: 'Password Reset Request - DocVault',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; text-align: center;">DocVault</h1>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #333; margin-top: 0;">Password Reset Request</h2>
            
            <p>Hello,</p>
            
            <p>We received a request to reset your password. Click the button below to create a new password:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Reset Password</a>
            </div>
            
            <p style="color: #666; font-size: 14px;">
              This link will expire in 1 hour for security reasons.
            </p>
            
            <p style="color: #666; font-size: 14px;">
              If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
            </p>
            
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              DocVault - Secure Document Management<br>
              This is an automated message, please do not reply.
            </p>
          </div>
        </body>
      </html>
    `,
    text: `Password Reset Request for DocVault\n\n
Hello,\n\n
We received a request to reset your password. Click the link below to create a new password:\n\n
${resetUrl}\n\n
This link will expire in 1 hour for security reasons.\n\n
If you didn't request this password reset, please ignore this email. Your password will remain unchanged.\n\n
- DocVault Team`,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw new Error('Failed to send password reset email');
  }
};

// Send welcome email
export const sendWelcomeEmail = async (email, name) => {
  const mailOptions = {
    from: process.env.SMTP_FROM || '"DocVault Support" <support@docvault.com>',
    to: email,
    subject: 'Welcome to DocVault!',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; text-align: center;">DocVault</h1>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #333; margin-top: 0;">Welcome to DocVault, ${name}!</h2>
            
            <p>Thank you for signing up for DocVault. We're excited to have you on board!</p>
            
            <p>With DocVault, you can:</p>
            <ul>
              <li>Securely store and manage your documents</li>
              <li>Organize files in folders</li>
              <li>Track document activity</li>
              <li>And much more!</li>
            </ul>
            
            <p>Get started by logging into your account.</p>
            
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              DocVault - Secure Document Management<br>
              This is an automated message, please do not reply.
            </p>
          </div>
        </body>
      </html>
    `,
    text: `Welcome to DocVault, ${name}!\n\n
Thank you for signing up for DocVault. We're excited to have you on board!\n\n
With DocVault, you can:\n
- Securely store and manage your documents\n
- Organize files in folders\n
- Track document activity\n
- And much more!\n\n
Get started by logging into your account.\n\n
- DocVault Team`,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    // Don't throw - welcome email failure shouldn't block signup
  }
};

export default transporter;
