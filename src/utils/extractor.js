import { Readability } from '@mozilla/readability';

export class ContentExtractor {
  constructor() {
    this.extractedData = {
      mainContent: '',
      articles: [],
      products: [],
      comments: [],
      tables: [],
      images: [],
      codes: []
    };
  }

  /**
   * 提取网页主体内容
   */
  async extractMainContent(html, url = 'https://example.com') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      const reader = new Readability(doc);
      const article = reader.parse();
      
      if (article) {
        this.extractedData.mainContent = article.content;
      }
      
      return this.extractedData;
    } catch (error) {
      console.error('提取主体内容失败:', error);
      throw new Error('提取主体内容失败: ' + error.message);
    }
  }

  /**
   * 提取所有类型内容
   */
  async extractAllContent(html, url = 'https://example.com') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');

      // 先提取所有自定义内容类型，再运行Readability（Readability会修改DOM结构）
      // 提取文章
      this.extractArticles(doc);

      // 提取产品信息
      this.extractProducts(doc);

      // 提取评论
      this.extractComments(doc);

      // 提取表格
      this.extractTables(doc);

      // 提取图片
      this.extractImages(doc, url);

      // 提取代码
      this.extractCodes(doc);

      // 最后提取主体内容
      try {
        const reader = new Readability(doc.cloneNode(true)); // 使用克隆节点避免影响原始DOM
        const article = reader.parse();
        if (article) {
          this.extractedData.mainContent = article.content;
        }
      } catch (readabilityError) {
        console.warn('Readability提取失败:', readabilityError);
        this.extractedData.mainContent = doc.body?.textContent || '';
      }

      return this.extractedData;
    } catch (error) {
      console.error('提取内容失败:', error);
      throw new Error('提取内容失败: ' + error.message);
    }
  }

  /**
   * 提取文章内容
   */
  extractArticles(doc) {
    const articles = [];
    const articleSelectors = ['article', '.article-container', '.article', '.post', '.blog-post', '.post-content', '.entry-content', '[role="article"]'];
    const seenElements = new Set();
    
    articleSelectors.forEach(selector => {
      const elements = doc.querySelectorAll(selector);
      elements.forEach((element) => {
        if (seenElements.has(element)) return;
        seenElements.add(element);
        
        // 查找最近的标题元素，向上查找
        let titleElement = element.querySelector('h1, h2, h3, .title, .post-title, .article-title');
        if (!titleElement) {
          // 向上查找父元素中的标题
          let parent = element.parentElement;
          for (let i = 0; i < 3 && parent; i++) {
            titleElement = parent.querySelector('h1, h2, h3, .title, .post-title');
            if (titleElement) break;
            parent = parent.parentElement;
          }
        }
        
        const title = titleElement ? titleElement.textContent.trim() : '无标题';
        const date = element.querySelector('time, .date, .post-date')?.textContent.trim() || '';
        
        // 收集所有段落文本
        let content = '';
        const paragraphs = element.querySelectorAll('p, h1, h2, h3, h4, ul, ol');
        paragraphs.forEach(p => {
          const text = p.textContent.trim();
          if (text && text.length > 20) {
            content += text + '\n\n';
          }
        });
        
        // 如果没有找到段落，直接使用元素文本
        if (!content) {
          content = element.textContent.trim();
        }
        
        // 过滤过短的内容
        if (content.length > 150) {
          articles.push({
            id: articles.length + 1,
            title,
            content: content.trim(),
            date,
            html: element.innerHTML
          });
        }
      });
    });

    // 如果没有找到文章，尝试提取页面主内容
    if (articles.length === 0) {
      const mainContent = doc.querySelector('main, #main, .main, .container');
      if (mainContent) {
        const title = doc.querySelector('h1, title') ? doc.querySelector('h1, title').textContent.trim() : '页面内容';
        const date = doc.querySelector('time, .date, .post-date')?.textContent.trim() || '';
        const content = mainContent.textContent.trim();
        if (content.length > 300) {
          articles.push({
            id: 1,
            title,
            content,
            date,
            html: mainContent.innerHTML
          });
        }
      }
    }

    this.extractedData.articles = articles;
  }

  /**
   * 提取产品信息
   */
  extractProducts(doc) {
    const products = [];
    const productSelectors = ['.product-list .product', '.items .item', '.goods-list .goods', '[data-product]', '.product'];
    const seenElements = new Set();
    
    productSelectors.forEach(selector => {
      const elements = doc.querySelectorAll(selector);
      elements.forEach(element => {
        if (seenElements.has(element)) return;
        seenElements.add(element);
        
        const name = element.querySelector('.product-name, .item-name, h3, .title')?.textContent.trim() || '未命名产品';
        const price = element.querySelector('.price, .product-price, .item-price')?.textContent.trim() || '';
        const description = element.querySelector('.description, .product-desc, .item-desc')?.textContent.trim() || 
                           element.querySelector(':not(.name):not(.price):not(img)')?.textContent.trim() || '';
        const image = element.querySelector('img')?.src || element.querySelector('img')?.getAttribute('data-src') || '';
        
        products.push({
          name,
          price,
          description,
          image
        });
      });
    });

    this.extractedData.products = products;
  }

  /**
   * 提取评论
   */
  extractComments(doc) {
    const comments = [];
    const commentSelectors = ['.comment', '.review', '.comment-item', '.review-item', '.comments-section .comment', 
                             '.comment-container', '.review-container', '#comments .comment'];
    const seenElements = new Set();
    
    commentSelectors.forEach(selector => {
      const elements = doc.querySelectorAll(selector);
      elements.forEach((element) => {
        if (seenElements.has(element)) return;
        seenElements.add(element);
        
        // 分步获取各个字段
        let author = '匿名用户';
        const authorSelectors = ['.author', '.comment-author', '.review-author', '.username', '[itemprop="author"]', '.commenter-name'];
        for (const sel of authorSelectors) {
          const authorElement = element.querySelector(sel);
          if (authorElement) {
            author = authorElement.textContent.trim();
            break;
          }
        }
        
        let date = '';
        const dateSelectors = ['.date', '.comment-date', '.review-date', 'time', '[itemprop="datePublished"]', '.post-date'];
        for (const sel of dateSelectors) {
          const dateElement = element.querySelector(sel);
          if (dateElement) {
            date = dateElement.textContent.trim();
            break;
          }
        }
        
        let rating = '';
        const ratingSelectors = ['.rating', '.star-rating', '.review-rating', '[itemprop="ratingValue"]', '.stars'];
        for (const sel of ratingSelectors) {
          const ratingElement = element.querySelector(sel);
          if (ratingElement) {
            if (ratingElement.textContent.trim()) {
              rating = ratingElement.textContent.trim();
            } else if (ratingElement?.style?.width) {
              // 处理星级评分样式
              const width = parseInt(ratingElement.style.width);
              rating = `${Math.round(width / 20)}星`;
            } else if (ratingElement.classList) {
              // 处理带星级的class
              const starMatch = ratingElement.className.match(/star-([0-9])/);
              if (starMatch) {
                rating = `${starMatch[1]}星`;
              }
            }
            break;
          }
        }
        
        // 获取评论内容
        let content = '';
        const contentSelectors = ['.comment-content', '.review-content', '.content', '.comment-text', '[itemprop="reviewBody"]', '.message'];
        for (const sel of contentSelectors) {
          const contentElement = element.querySelector(sel);
          if (contentElement) {
            content = contentElement.textContent.trim();
            break;
          }
        }
        
        // 如果没有找到内容元素，尝试收集所有文本节点
        if (!content) {
          const walker = doc.createTreeWalker(element, NodeFilter.SHOW_TEXT, null, false);
          let node;
          const textParts = [];
          while (node = walker.nextNode()) {
            const text = node.textContent.trim();
            // 过滤掉元数据元素的文本
            if (text && text.length > 10 && !author.includes(text) && !date.includes(text) && !rating.includes(text)) {
              textParts.push(text);
            }
          }
          content = textParts.join(' ').trim();
        }
        
        // 评论内容存在且长度达标时添加
        if (content && content.length > 20) {
          comments.push({
            id: comments.length + 1,
            author,
            date,
            rating,
            content
          });
        }
      });
    });

    this.extractedData.comments = comments;
  }

  /**
   * 提取表格数据
   */
  extractTables(doc) {
    const tables = [];
    const tableElements = doc.querySelectorAll('table');
    
    tableElements.forEach((table, index) => {
      const headers = [];
      const rows = [];
      
      // 提取表头
      const headerRows = table.querySelectorAll('thead tr, tr:first-child');
      if (headerRows.length > 0) {
        const headerCells = headerRows[0].querySelectorAll('th, td');
        headerCells.forEach(cell => headers.push(cell.textContent.trim()));
      }

      // 提取表体
      const bodyRows = table.querySelectorAll('tbody tr, tr:not(:first-child)');
      bodyRows.forEach(row => {
        const cells = row.querySelectorAll('td, th');
        const rowData = [];
        cells.forEach(cell => rowData.push(cell.textContent.trim()));
        rows.push(rowData);
      });

      tables.push({
        id: index + 1,
        name: `表格 ${index + 1}`,
        headers,
        rows,
        html: table.innerHTML
      });
    });

    this.extractedData.tables = tables;
  }

  /**
   * 提取图片
   */
  extractImages(doc, baseUrl) {
    const images = [];
    const imgElements = doc.querySelectorAll('img');
    
    imgElements.forEach((img, index) => {
      const src = img.src || img.getAttribute('data-src') || img.getAttribute('data-original') || '';
      const alt = img.alt || `图片 ${index + 1}`;
      const width = img.width;
      const height = img.height;
      
      if (src) {
        images.push({
          id: index + 1,
          url: new URL(src, baseUrl).href,
          alt,
          width,
          height
        });
      }
    });

    this.extractedData.images = images;
  }

  /**
   * 提取代码片段
   */
  extractCodes(doc) {
    const codes = [];
    const codeSelectors = ['pre code', 'pre > code', '.code-section pre code', '.code-block code', '[class*="language-"]'];
    const seenElements = new Set();
    
    // 先处理pre中的code块
    codeSelectors.forEach(selector => {
      const elements = doc.querySelectorAll(selector);
      elements.forEach((element) => {
        if (seenElements.has(element)) return;
        seenElements.add(element);
        
        let code = element.textContent || '';
        // 处理HTML实体编码
        code = code.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        code = code.trim();
        
        let language = 'plaintext';
        
        // 从class提取语言信息
        if (element.className) {
          const langMatch = element.className.match(/language-([a-z0-9]+)/i);
          if (langMatch) {
            language = langMatch[1].toLowerCase();
          } else {
            language = element.className;
          }
        } else if (element.parentElement?.className) {
          // 从父元素提取语言信息
          const langMatch = element.parentElement.className.match(/language-([a-z0-9]+)/i);
          if (langMatch) {
            language = langMatch[1].toLowerCase();
          }
        }
        
        // 根据内容自动判断语言
        if (language === 'plaintext') {
          if (code.includes('<template') || code.includes('<script') || code.includes('<style')) {
            language = 'vue';
          } else if (code.includes('function') || code.includes('const ') || code.includes('let ')) {
            language = 'javascript';
          } else if (code.includes('import ') || code.includes('export ')) {
            language = 'javascript';
          } else if (code.startsWith('<!DOCTYPE') || code.includes('<html')) {
            language = 'html';
          }
        }
        
        if (code && code.length > 10) {
          codes.push({
            id: codes.length + 1,
            code,
            language,
            html: element.innerHTML
          });
        }
      });
    });

    // 处理独立的pre块（没有内部code标签的情况）
    const preElements = doc.querySelectorAll('pre:not(:has(code))');
    preElements.forEach((element) => {
      if (seenElements.has(element)) return;
      seenElements.add(element);
      
      let code = element.textContent.trim();
      code = code.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      
      if (code && code.length > 10) {
        let language = 'plaintext';
        if (code.includes('<template') || code.includes('<script')) {
          language = 'vue';
        }
        
        codes.push({
          id: codes.length + 1,
          code,
          language,
          html: element.innerHTML
        });
      }
    });

    // 如果没有找到pre包裹的code，尝试直接提取独立的code块
    if (codes.length === 0) {
      const standaloneCodes = doc.querySelectorAll('code:not(pre code)');
      standaloneCodes.forEach((element) => {
        const code = element.textContent.trim();
        if (code && code.length > 10) {
          codes.push({
            id: codes.length + 1,
            code,
            language: 'plaintext',
            html: element.innerHTML
          });
        }
      });
    }

    this.extractedData.codes = codes;
  }

  /**
   * 批量下载图片
   */
  downloadImages(images) {
    images.forEach((image, index) => {
      const a = document.createElement('a');
      a.href = image.url;
      a.download = `image_${index + 1}.${image.url.split('.').pop()}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
  }

  /**
   * 重置提取数据
   */
  reset() {
    this.extractedData = {
      mainContent: '',
      articles: [],
      products: [],
      comments: [],
      tables: [],
      images: [],
      codes: []
    };
  }
}