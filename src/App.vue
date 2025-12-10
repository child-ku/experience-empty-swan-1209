<template>
  <div class="app-container">
    <h1>🧰 网页内容提取工具</h1>

    <div class="container">
      <div class="input-group">
        <input
          v-model="url"
          type="text"
          placeholder="请输入要提取的网页URL..."
          @keyup.enter="extractAll"
        />
      </div>

      <div class="btn-group">
        <button class="btn-primary" @click="extractAll" :disabled="loading || !url">
          {{ loading ? '提取中...' : '一键提取全部' }}
        </button>
        <button class="btn-success" @click="loadTestPage">加载测试页面</button>
        <button class="btn-warning" @click="clearResults">清空结果</button>
      </div>

      <div v-if="errorMessage" class="error">
        {{ errorMessage }}
      </div>
    </div>

    <div class="container">
      <div class="tab-nav">
        <button
          class="tab-btn" 
          :class="{ active: activeTab === 'main' }"
          @click="activeTab = 'main'"
        >
          主体内容
        </button>
        <button
          class="tab-btn" 
          :class="{ active: activeTab === 'articles' }"
          @click="activeTab = 'articles'"
        >
          文章内容
        </button>
        <button
          class="tab-btn" 
          :class="{ active: activeTab === 'products' }"
          @click="activeTab = 'products'"
        >
          产品信息
        </button>
        <button
          class="tab-btn" 
          :class="{ active: activeTab === 'comments' }"
          @click="activeTab = 'comments'"
        >
          用户评论
        </button>
        <button
          class="tab-btn" 
          :class="{ active: activeTab === 'tables' }"
          @click="activeTab = 'tables'"
        >
          表格数据
        </button>
        <button
          class="tab-btn" 
          :class="{ active: activeTab === 'images' }"
          @click="activeTab = 'images'"
        >
          图片资源
        </button>
        <button
          class="tab-btn" 
          :class="{ active: activeTab === 'code' }"
          @click="activeTab = 'code'"
        >
          代码片段
        </button>
      </div>

      <div class="tab-content">
        <!-- 主体内容标签页 -->
        <div v-show="activeTab === 'main'">
          <div v-if="mainContent" class="result-section">
            <h3>📄 {{ mainContent.title }}</h3>
            <p v-if="mainContent.byline" style="color: #666; margin-bottom: 15px;">
              {{ mainContent.byline }}
            </p>
            <p v-if="mainContent.excerpt" style="color: #666; margin-bottom: 15px;">
              <strong>摘要:</strong> {{ mainContent.excerpt }}
            </p>
            <div class="extracted-content" v-html="mainContent.content"></div>
            <div class="btn-group" style="margin-top: 20px;">
              <button class="btn-success" @click="exportMainText">导出纯文本</button>
              <button class="btn-success" @click="exportMainJSON">导出JSON</button>
            </div>
          </div>
        </div>

        <!-- 文章内容标签页 -->
        <div v-show="activeTab === 'articles'">
          <div v-if="articleContent" class="result-section">
            <h3>📰 提取到 {{ articleContent.count }} 篇文章</h3>
            <div v-for="(article, index) in articleContent.data" :key="index" style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #eee;">
              <h4>{{ index + 1 }}. {{ article.title }}</h4>
              <p style="margin: 10px 0;">{{ article.content.substring(0, 300) }}...</p>
              <button class="btn-primary" style="padding: 6px 12px; font-size: 14px;" @click="viewFullArticle(article)">
                查看全文
              </button>
            </div>
            <button v-if="articleContent.count > 0" class="btn-success" @click="exportArticles">导出所有文章</button>
          </div>
        </div>

        <!-- 产品信息标签页 -->
        <div v-show="activeTab === 'products'">
          <div v-if="productContent" class="result-section">
            <h3>🛍️ 提取到 {{ productContent.count }} 个产品</h3>
            <div v-for="(product, index) in productContent.data" :key="index" style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #eee;">
              <h4>{{ index + 1 }}. {{ product.name }}</h4>
              <p><strong>价格:</strong> {{ product.price }}</p>
              <p v-if="product.description"><strong>描述:</strong> {{ product.description }}</p>
              <img v-if="product.image" :src="product.image" :alt="product.name" style="max-width: 200px; margin-top: 10px; border-radius: 4px;" />
            </div>
            <button v-if="productContent.count > 0" class="btn-success" @click="exportProducts">导出产品数据</button>
          </div>
        </div>

        <!-- 用户评论标签页 -->
        <div v-show="activeTab === 'comments'">
          <div v-if="commentContent" class="result-section">
            <h3>💬 提取到 {{ commentContent.count }} 条评论</h3>
            <div v-for="(comment, index) in commentContent.data" :key="index" style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #eee;">
              <h4>{{ index + 1 }}. {{ comment.author }}</h4>
              <p style="color: #666; font-size: 14px;">{{ comment.date }}</p>
              <p v-if="comment.rating" style="color: #f39c12;">{{ comment.rating }}</p>
              <p style="margin: 10px 0;">{{ comment.content }}</p>
            </div>
            <button v-if="commentContent.count > 0" class="btn-success" @click="exportComments">导出评论数据</button>
          </div>
        </div>

        <!-- 表格数据标签页 -->
        <div v-show="activeTab === 'tables'">
          <div v-if="tableContent" class="result-section">
            <h3>📊 提取到 {{ tableContent.count }} 个表格</h3>
            <div v-for="(table, index) in tableContent.tables" :key="index" style="margin-bottom: 30px;">
              <h4>表格 {{ table.tableIndex }}</h4>
              <div class="table-container">
                <table class="extracted-table">
                  <thead v-if="table.headers.length > 0">
                    <tr>
                      <th v-for="(header, hIndex) in table.headers" :key="hIndex">{{ header }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, rIndex) in table.rows" :key="rIndex">
                      <td v-for="(cell, cIndex) in row" :key="cIndex">{{ cell }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <button class="btn-success" style="margin-top: 10px; padding: 6px 12px; font-size: 14px;" @click="exportTable(table, index)">
                导出表格{{ table.tableIndex }}
              </button>
            </div>
          </div>
        </div>

        <!-- 图片资源标签页 -->
        <div v-show="activeTab === 'images'">
          <div v-if="imageContent" class="result-section">
            <h3>🖼️ 提取到 {{ imageContent.count }} 张图片</h3>
            <button class="btn-danger" style="margin-bottom: 20px;" @click="downloadAllImages">批量下载所有图片</button>
            <div class="image-grid">
              <div v-for="(image, index) in imageContent.images" :key="index" class="image-item">
                <img :src="image.url" :alt="image.alt" @error="handleImageError($event, index)" />
                <p style="font-size: 13px; color: #666;">{{ image.alt }}</p>
                <button class="btn-primary" style="width: 100%; padding: 6px; font-size: 13px;" @click="downloadSingleImage(image, index)">
                  下载
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 代码片段标签页 -->
        <div v-show="activeTab === 'code'">
          <div v-if="codeContent" class="result-section">
            <h3>💻 提取到 {{ codeContent.count }} 段代码</h3>
            <div v-for="(code, index) in codeContent.codeBlocks" :key="index" style="margin-bottom: 20px;">
              <h4>代码 {{ index + 1 }} ({{ code.language }})</h4>
              <div class="code-block">
                <pre><code>{{ code.content }}</code></pre>
              </div>
              <div class="btn-group" style="margin-top: 10px;">
                <button class="btn-success" style="padding: 6px 12px; font-size: 14px;" @click="exportCode(code, index)">
                  导出代码
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import { ContentExtractor } from './utils/extractor'
import { HttpUtils } from './utils/http'

export default {
  name: 'App',
  setup() {
    const url = ref('')
    const loading = ref(false)
    const errorMessage = ref('')
    const activeTab = ref('main')

    const mainContent = ref(null)
    const articleContent = ref(null)
    const productContent = ref(null)
    const commentContent = ref(null)
    const tableContent = ref(null)
    const imageContent = ref(null)
    const codeContent = ref(null)

    const loadTestPage = () => {
      url.value = window.location.origin + '/test-page.html'
      errorMessage.value = ''
    }

    const extractAll = async () => {
      if (!url.value.trim()) {
        errorMessage.value = '请输入网页URL'
        return
      }

      if (!HttpUtils.isValidUrl(url.value)) {
        errorMessage.value = '请输入有效的URL地址'
        return
      }

      loading.value = true
      errorMessage.value = ''

      try {
        const html = await HttpUtils.getHtml(url.value)
        
        // 提取主体内容
        mainContent.value = ContentExtractor.extractMainContent(html, url.value)
        
        // 提取文章内容
        articleContent.value = ContentExtractor.extractContentType(html, 'article')
        
        // 提取产品信息
        productContent.value = ContentExtractor.extractContentType(html, 'product')
        
        // 提取评论内容
        commentContent.value = ContentExtractor.extractContentType(html, 'comment')
        
        // 提取表格数据
        tableContent.value = ContentExtractor.extractTables(html)
        
        // 提取图片
        imageContent.value = ContentExtractor.extractImages(html, url.value)
        
        // 提取代码片段
        codeContent.value = ContentExtractor.extractCode(html)
        
        if (mainContent.value.error) {
          errorMessage.value = `提取失败: ${mainContent.value.error}`
        }
      } catch (error) {
        errorMessage.value = `获取网页失败: ${error.message}`
      } finally {
        loading.value = false
      }
    }

    const clearResults = () => {
      url.value = ''
      errorMessage.value = ''
      mainContent.value = null
      articleContent.value = null
      productContent.value = null
      commentContent.value = null
      tableContent.value = null
      imageContent.value = null
      codeContent.value = null
    }

    const exportMainText = () => {
      if (mainContent.value) {
        ContentExtractor.exportText(mainContent.value.textContent, 'main-content.txt')
      }
    }

    const exportMainJSON = () => {
      if (mainContent.value) {
        ContentExtractor.exportJSON(mainContent.value, 'main-content.json')
      }
    }

    const exportArticles = () => {
      if (articleContent.value) {
        ContentExtractor.exportJSON(articleContent.value.data, 'articles.json')
      }
    }

    const exportProducts = () => {
      if (productContent.value) {
        ContentExtractor.exportJSON(productContent.value.data, 'products.json')
      }
    }

    const exportComments = () => {
      if (commentContent.value) {
        ContentExtractor.exportJSON(commentContent.value.data, 'comments.json')
      }
    }

    const exportTable = (table, index) => {
      ContentExtractor.exportJSON(table, `table-${index + 1}.json`)
    }

    const downloadAllImages = () => {
      if (imageContent.value && imageContent.value.images.length > 0) {
        ContentExtractor.downloadImages(imageContent.value.images)
      }
    }

    const downloadSingleImage = (image, index) => {
      ContentExtractor.downloadImages([image])
    }

    const exportCode = (code, index) => {
      ContentExtractor.exportText(code.content, `code-${index + 1}.${code.language || 'txt'}`)
    }

    const viewFullArticle = (article) => {
      window.open(`data:text/html,${encodeURIComponent(article.html)}`, '_blank')
    }

    const handleImageError = (event, index) => {
      event.target.src = `https://via.placeholder.com/200x150?text=Image+${index + 1}+Failed`
    }

    return {
      url,
      loading,
      errorMessage,
      activeTab,
      mainContent,
      articleContent,
      productContent,
      commentContent,
      tableContent,
      imageContent,
      codeContent,
      extractAll,
      loadTestPage,
      clearResults,
      exportMainText,
      exportMainJSON,
      exportArticles,
      exportProducts,
      exportComments,
      exportTable,
      downloadAllImages,
      downloadSingleImage,
      exportCode,
      viewFullArticle,
      handleImageError
    }
  }
}
</script>
