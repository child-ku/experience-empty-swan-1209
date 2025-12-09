<template>
  <div class="container">
    <header class="header">
      <h1>🌐 网页内容提取工具</h1>
      <p>一键提取网页主体内容、文章、产品、评论、表格、图片和代码片段</p>
    </header>

    <div class="control-panel">
      <div class="input-group">
        <label for="urlInput">网页URL或HTML代码</label>
        <textarea
          id="urlInput"
          v-model="inputContent"
          placeholder="输入网页地址或粘贴HTML代码，输入 ./test-page.html 可测试内置演示页面"
          rows="4"
          @keyup.enter="startExtraction"
        ></textarea>
        <div class="tip">💡 输入 <code>./test-page.html</code> 可快速测试评论、代码、产品等全类型内容提取</div>
      </div>

      <div class="extraction-types">
        <label class="extraction-type">
          <input v-model="extractionOptions.mainContent" type="checkbox" />
          <span>📄 主体内容</span>
        </label>
        <label class="extraction-type">
          <input v-model="extractionOptions.articles" type="checkbox" />
          <span>📰 文章内容</span>
        </label>
        <label class="extraction-type">
          <input v-model="extractionOptions.products" type="checkbox" />
          <span>🛍️ 产品信息</span>
        </label>
        <label class="extraction-type">
          <input v-model="extractionOptions.comments" type="checkbox" />
          <span>💬 用户评论</span>
        </label>
        <label class="extraction-type">
          <input v-model="extractionOptions.tables" type="checkbox" />
          <span>📊 表格数据</span>
        </label>
        <label class="extraction-type">
          <input v-model="extractionOptions.images" type="checkbox" />
          <span>🖼️ 图片资源</span>
        </label>
        <label class="extraction-type">
          <input v-model="extractionOptions.codes" type="checkbox" />
          <span>💻 代码片段</span>
        </label>
      </div>

      <div class="btn-group">
        <button class="btn btn-primary" @click="startExtraction" :disabled="loading || !inputContent">
          <span v-if="!loading">🚀 开始提取</span>
          <span v-else>⏳ 提取中...</span>
        </button>
        <button class="btn btn-secondary" @click="loadTestPage">🧪 加载测试页面</button>
        <button class="btn btn-secondary" @click="clearAll">🗑️ 清空内容</button>
        <button class="btn btn-success" @click="exportData" :disabled="!hasData">📥 导出数据</button>
      </div>

      <div v-if="error" class="error">❌ {{ error }}</div>
    </div>

    <div class="content-area">
      <div class="panel">
        <h3>🎯 提取结果</h3>
        <div v-if="loading" class="loading">
          <span>正在分析网页内容...</span>
        </div>
        <div v-else-if="!hasData" class="loading">
          <span>请输入网页地址或HTML代码开始提取</span>
        </div>
        <div v-else class="extracted-content">
          <div v-if="extractionOptions.mainContent && extractedData.mainContent">
            <h4>📄 主体内容</h4>
            <div v-html="extractedData.mainContent"></div>
          </div>

          <div v-if="extractionOptions.articles && extractedData.articles.length > 0">
            <h4>📰 提取的文章 ({{ extractedData.articles.length }})</h4>
            <div v-for="(article, index) in extractedData.articles" :key="index" style="margin: 16px 0; padding: 16px; background: white; border-radius: 8px;">
              <h5>{{ article.title }}</h5>
              <p v-if="article.date" style="font-size: 12px; color: #6b7280;">{{ article.date }}</p>
              <p style="margin: 8px 0;">{{ article.content.substring(0, 200) }}...</p>
            </div>
          </div>

          <div v-if="extractionOptions.products && extractedData.products.length > 0">
            <h4>🛍️ 提取的产品 ({{ extractedData.products.length }})</h4>
            <div v-for="(product, index) in extractedData.products" :key="index" style="margin: 16px 0; padding: 16px; background: white; border-radius: 8px;">
              <h5>{{ product.name }}</h5>
              <p style="color: #10b981; font-weight: 600;">{{ product.price }}</p>
              <p v-if="product.description">{{ product.description }}</p>
              <img v-if="product.image" :src="product.image" :alt="product.name" style="max-width: 100px; margin-top: 8px;" />
            </div>
          </div>

          <div v-if="extractionOptions.comments && extractedData.comments.length > 0">
            <h4>💬 用户评论 ({{ extractedData.comments.length }})</h4>
            <div v-for="(comment, index) in extractedData.comments" :key="index" style="margin: 16px 0; padding: 16px; background: white; border-radius: 8px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <strong>{{ comment.author }}</strong>
                <span v-if="comment.rating" style="color: #f59e0b;">{{ comment.rating }}</span>
              </div>
              <p v-if="comment.date" style="font-size: 12px; color: #6b7280;">{{ comment.date }}</p>
              <p style="margin: 8px 0;">{{ comment.content }}</p>
            </div>
          </div>

          <div v-if="extractionOptions.tables && extractedData.tables.length > 0">
            <h4>📊 表格数据 ({{ extractedData.tables.length }})</h4>
            <div v-for="(table, index) in extractedData.tables" :key="index" style="margin: 16px 0;">
              <h5>{{ table.name }}</h5>
              <div v-html="table.html"></div>
            </div>
          </div>

          <div v-if="extractionOptions.images && extractedData.images.length > 0">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <h4>🖼️ 图片资源 ({{ extractedData.images.length }})</h4>
              <button class="btn btn-success" style="padding: 6px 12px; font-size: 12px;" @click="downloadAllImages">
                📥 全部下载
              </button>
            </div>
            <div class="image-grid">
              <div v-for="(image, index) in extractedData.images" :key="index" class="image-item">
                <img :src="image.url" :alt="image.alt" />
                <div style="font-size: 12px; color: #6b7280;">{{ image.alt }}</div>
                <button class="btn btn-secondary" style="width: 100%; padding: 4px; font-size: 12px; margin-top: 4px;" @click="downloadImage(image.url, index)">
                  💾 下载
                </button>
              </div>
            </div>
          </div>

          <div v-if="extractionOptions.codes && extractedData.codes.length > 0">
            <h4>💻 代码片段 ({{ extractedData.codes.length }})</h4>
            <div v-for="(code, index) in extractedData.codes" :key="index" style="margin: 16px 0;">
              <div style="font-size: 12px; color: #6b7280; margin-bottom: 8px;">{{ code.language }}</div>
              <pre class="code-block"><code>{{ code.code }}</code></pre>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h3>🔧 操作日志</h3>
        <div style="font-size: 14px; line-height: 1.8;">
          <div v-for="(log, index) in logs" :key="index" style="margin-bottom: 8px; padding: 8px; background: white; border-radius: 4px;">
            <span style="color: #6b7280; font-size: 12px;">{{ log.time }}</span>
            <div>{{ log.message }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { ContentExtractor } from './utils/extractor';

const extractor = new ContentExtractor();

const inputContent = ref('');
const loading = ref(false);
const error = ref('');
const logs = ref([]);

const extractionOptions = reactive({
  mainContent: true,
  articles: true,
  products: true,
  comments: true,
  tables: true,
  images: true,
  codes: true
});

const extractedData = reactive({
  mainContent: '',
  articles: [],
  products: [],
  comments: [],
  tables: [],
  images: [],
  codes: []
});

const hasData = computed(() => {
  return extractedData.mainContent ||
    extractedData.articles.length > 0 ||
    extractedData.products.length > 0 ||
    extractedData.comments.length > 0 ||
    extractedData.tables.length > 0 ||
    extractedData.images.length > 0 ||
    extractedData.codes.length > 0;
});

const addLog = (message) => {
  logs.value.unshift({
    time: new Date().toLocaleTimeString('zh-CN'),
    message
  });
};

const startExtraction = async () => {
  if (!inputContent.value.trim()) {
    error.value = '请输入网页地址或HTML代码';
    return;
  }

  loading.value = true;
  error.value = '';
  addLog('开始提取网页内容...');

  try {
    extractor.reset();
    let html = '';
    let url = 'https://example.com';

    // 判断输入是URL还是HTML
    if (inputContent.value.startsWith('http')) {
      url = inputContent.value;
      addLog(`正在下载网页: ${url}`);
      
      try {
        // 尝试使用多个公共代理解决跨域问题
        let proxyUrls = [
          `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
          `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`
        ];
        
        let success = false;
        for (let proxyUrl of proxyUrls) {
          try {
            const response = await fetch(proxyUrl, { timeout: 10000 });
            if (response.ok) {
              const data = await response.json();
              html = data.contents || data.data || data;
              success = true;
              addLog(`通过代理 ${proxyUrl.split('/')[2]} 成功获取网页内容`);
              break;
            }
          } catch (proxyError) {
            addLog(`代理 ${proxyUrl.split('/')[2]} 失败，尝试下一个代理`);
            continue;
          }
        }
        
        if (!success) {
          throw new Error('所有代理服务均无法访问，请尝试粘贴HTML代码进行分析');
        }
      } catch (proxyError) {
        throw new Error(`获取网页失败: ${proxyError.message}`);
      }
    } else if (inputContent.value.includes('<!DOCTYPE') || inputContent.value.includes('<html') || inputContent.value.includes('<body')) {
      html = inputContent.value;
      addLog('正在分析本地HTML代码');
    } else {
      // 测试页面特殊处理
      if (inputContent.value === './test-page.html') {
        addLog('正在加载本地测试页面');
        const response = await fetch('/test-page.html');
        html = await response.text();
      } else {
        throw new Error('请输入有效的URL地址或HTML代码');
      }
    }

    addLog('正在分析和提取内容...');
    const result = await extractor.extractAllContent(html, url);

    // 更新提取结果
    Object.assign(extractedData, result);

    addLog('提取完成！');
    addLog(`共提取到: 文章${result.articles.length}篇, 产品${result.products.length}个, 评论${result.comments.length}条, 表格${result.tables.length}个, 图片${result.images.length}张, 代码${result.codes.length}段`);
  } catch (err) {
    error.value = err.message;
    addLog(`提取失败: ${err.message}`);
  } finally {
    loading.value = false;
  }
};

const loadTestPage = () => {
  inputContent.value = './test-page.html';
  addLog('已加载测试页面地址');
};

const clearAll = () => {
  inputContent.value = '';
  error.value = '';
  extractor.reset();
  Object.assign(extractedData, extractor.extractedData);
  addLog('已清空所有内容');
};

const exportData = () => {
  const dataStr = JSON.stringify(extractedData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `web-content-extractor-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  addLog('已导出提取数据');
};

const downloadImage = (imageUrl, index) => {
  const a = document.createElement('a');
  a.href = imageUrl;
  a.download = `extracted_image_${index + 1}.${imageUrl.split('.').pop()}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  addLog(`已下载图片: ${imageUrl}`);
};

const downloadAllImages = () => {
  extractor.downloadImages(extractedData.images);
  addLog(`已批量下载 ${extractedData.images.length} 张图片`);
};

// 初始化日志
addLog('网页内容提取工具已就绪');
</script>