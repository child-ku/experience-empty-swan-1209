import { Readability } from '@mozilla/readability'
import { saveAs } from 'file-saver'

/**
 * 网页内容提取工具类
 */
export class ContentExtractor {
  /**
   * 提取网页主体内容
   * @param {string} html HTML内容
   * @param {string} url 网页URL
   * @returns {Object} 提取结果
   */
  static escapeHtml(unsafe) {
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
  }

  static unescapeHtml(safe) {
    return safe
         .replace(/&amp;/g, "&")
         .replace(/&lt;/g, "<")
         .replace(/&gt;/g, ">")
         .replace(/&quot;/g, '"')
         .replace(/&#039;/g, "'");
  }

  static extractMainContent(html, url) {
    try {
      // 在浏览器中直接创建隐藏的DOM来解析HTML
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      // 转义所有code标签内的内容，避免Readability解析代码为HTML
      const codeElements = doc.querySelectorAll('code');
      codeElements.forEach(code => {
        if (code.textContent) {
          code.textContent = this.escapeHtml(code.textContent);
        }
      });
      
      const reader = new Readability(doc)
      const article = reader.parse()
      
      return {
        success: true,
        title: article.title,
        content: article.content,
        textContent: article.textContent,
        length: article.length,
        byline: article.byline,
        excerpt: article.excerpt
      }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 提取特定类型内容
   * @param {string} html HTML内容
   * @param {string} type 提取类型: article, product, comment
   * @returns {Object} 提取结果
   */
  static extractContentType(html, type) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const results = []

      switch (type) {
        case 'article':
          // 提取文章内容
          const articles = doc.querySelectorAll('article, .article, .post, .blog-post')
          articles.forEach(article => {
            results.push({
              title: article.querySelector('h1, h2, .title')?.textContent?.trim() || '无标题',
              content: article.textContent.trim(),
              html: article.outerHTML
            })
          })
          break

        case 'product':
          // 提取产品信息
          const products = doc.querySelectorAll('.product, .item, .goods')
          products.forEach(product => {
            results.push({
              name: product.querySelector('.product-name, .item-title, h3')?.textContent?.trim() || '无名称',
              price: product.querySelector('.price, .product-price')?.textContent?.trim() || '无价格',
              image: product.querySelector('img')?.src || '',
              description: product.querySelector('.description, .product-desc')?.textContent?.trim() || ''
            })
          })
          break

        case 'comment':
          // 提取评论内容
          const comments = doc.querySelectorAll('.comment, .review, .comment-item')
          comments.forEach(comment => {
            results.push({
              author: comment.querySelector('.author, .comment-author')?.textContent?.trim() || '匿名用户',
              date: comment.querySelector('.date, .comment-date')?.textContent?.trim() || '',
              content: comment.querySelector('.comment-content, .review-content')?.textContent?.trim() || '',
              rating: comment.querySelector('.rating, .star-rating')?.textContent?.trim() || ''
            })
          })
          break
      }

      return { success: true, data: results, count: results.length }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 提取表格数据
   * @param {string} html HTML内容
   * @returns {Object} 提取结果
   */
  static extractTables(html) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const tables = doc.querySelectorAll('table')
      const tableData = []

      tables.forEach((table, index) => {
        const headers = []
        const rows = []

        // 获取表头
        const headerRows = table.querySelectorAll('thead tr, tr:first-child')
        if (headerRows.length > 0) {
          headerRows[0].querySelectorAll('th, td').forEach(cell => {
            headers.push(cell.textContent.trim())
          })
        }

        // 获取表体内容
        const bodyRows = table.querySelectorAll('tbody tr, tr:not(:first-child)')
        bodyRows.forEach(row => {
          const rowData = []
          row.querySelectorAll('td, th').forEach(cell => {
            rowData.push(cell.textContent.trim())
          })
          if (rowData.length > 0) {
            rows.push(rowData)
          }
        })

        if (rows.length > 0) {
          tableData.push({
            tableIndex: index + 1,
            headers,
            rows,
            rowCount: rows.length
          })
        }
      })

      return { success: true, tables: tableData, count: tableData.length }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 提取图片
   * @param {string} html HTML内容
   * @param {string} baseUrl 基础URL
   * @returns {Object} 提取结果
   */
  static extractImages(html, baseUrl) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const images = doc.querySelectorAll('img')
      const imageData = []

      images.forEach((img, index) => {
        const src = img.src || img.getAttribute('data-src') || img.getAttribute('data-original')
        if (src) {
          imageData.push({
            index: index + 1,
            url: src,
            alt: img.alt || `图片${index + 1}`,
            width: img.width || '未知',
            height: img.height || '未知'
          })
        }
      })

      return { success: true, images: imageData, count: imageData.length }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 提取代码片段
   * @param {string} html HTML内容
   * @returns {Object} 提取结果
   */
  static extractCode(html) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const codeBlocks = []

      // 提取pre/code标签中的代码
      const codeElements = doc.querySelectorAll('pre code, code')
      codeElements.forEach((code, index) => {
        let codeText = code.textContent.trim()
        if (codeText.length > 0) {
          // 反转义代码内容以恢复原始格式
          codeText = this.unescapeHtml(codeText)
          const language = code.className.replace('language-', '') || 'unknown'
          codeBlocks.push({
            index: index + 1,
            language,
            content: codeText,
            length: codeText.length
          })
        }
      })

      return { success: true, codeBlocks, count: codeBlocks.length }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 批量下载图片
   * @param {Array} images 图片数组
   */
  static async downloadImages(images) {
    for (let i = 0; i < images.length; i++) {
      try {
        const response = await fetch(images[i].url)
        const blob = await response.blob()
        const extension = images[i].url.split('.').pop() || 'jpg'
        const filename = `image_${i + 1}.${extension}`
        saveAs(blob, filename)
      } catch (error) {
        console.error(`下载图片失败: ${images[i].url}`, error)
      }
    }
  }

  /**
   * 导出数据为JSON
   * @param {Object} data 数据
   * @param {string} filename 文件名
   */
  static exportJSON(data, filename = 'extracted-data.json') {
    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    saveAs(blob, filename)
  }

  /**
   * 导出为纯文本
   * @param {string} text 文本内容
   * @param {string} filename 文件名
   */
  static exportText(text, filename = 'extracted-text.txt') {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    saveAs(blob, filename)
  }
}
