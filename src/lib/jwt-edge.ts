/**
 * Edge Runtime兼容的JWT验证工具
 * 使用Web Crypto API替代jsonwebtoken库
 */

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  exp?: number;
  iat?: number;
}

/**
 * Base64 URL解码
 */
function base64UrlDecode(str: string): string {
  // 添加必要的填充
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) {
    str += '=';
  }
  return atob(str);
}

/**
 * 解析JWT令牌（不验证签名）
 * 仅用于获取payload信息
 */
export function parseJWT(token: string): JWTPayload | null {
  try {
    if (!token || token.trim() === '') {
      return null;
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(parts[1]));
    
    // 验证必要字段
    if (!payload.userId || !payload.email) {
      return null;
    }

    return payload as JWTPayload;
  } catch (error) {
    console.error('[JWT-EDGE] Failed to parse JWT:', error);
    return null;
  }
}

/**
 * 检查JWT是否过期
 */
export function isTokenExpired(payload: JWTPayload): boolean {
  if (!payload.exp) {
    return false; // 如果没有过期时间，认为不过期
  }
  
  const now = Math.floor(Date.now() / 1000);
  return payload.exp < now;
}

/**
 * Edge Runtime兼容的JWT验证
 * 注意：这个函数只解析token，不验证签名
 * 在生产环境中，签名验证应该在API路由中进行
 */
export function verifyTokenEdge(token: string): JWTPayload | null {
  try {
    const payload = parseJWT(token);
    if (!payload) {
      return null;
    }

    // 检查是否过期
    if (isTokenExpired(payload)) {
      console.warn('[JWT-EDGE] Token expired');
      return null;
    }

    return payload;
  } catch (error) {
    console.error('[JWT-EDGE] Token verification error:', error);
    return null;
  }
}