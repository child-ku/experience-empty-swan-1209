/**
 * HTTP工具类，用于获取网页内容
 */
export class HttpUtils {
  /**
   * 获取网页HTML内容
   * @param {string} url 网页URL
   * @returns {Promise<string>} HTML内容
   */
  static async getHtml(url) {
    try {
      const parsedUrl = new URL(url);
      
      // 对于同源URL（包括localhost）直接请求
      if (parsedUrl.origin === window.location.origin) {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP错误: ${response.status}`);
        }
        return await response.text();
      }
      
      // 外部URL使用CORS代理
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
      const response = await fetch(proxyUrl);
      const data = await response.json();
      
      if (!data || !data.contents) {
        throw new Error('无法获取网页内容');
      }
      
      return data.contents;
    } catch (error) {
      throw new Error(`获取网页失败: ${error.message}`);
    }
  }

  /**
   * 验证URL格式
   * @param {string} url 要验证的URL
   * @returns {boolean} 是否为有效URL
   */
  static isValidUrl(url) {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }
}
