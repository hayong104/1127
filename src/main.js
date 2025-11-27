import './style.css'

const app = document.querySelector('#app')
const apiKey = import.meta.env?.VITE_OPENAI_API_KEY
const chatHistory = [
  {
    role: 'system',
    content:
      'You are a cheerful Santa helper that recommends cozy dinner menus for tonight. Suggest Korean options first, keep answers under 120 words, and add a short festive wish.',
  },
  {
    role: 'assistant',
    content:
      '메리 크리스마스! 오늘 저녁 취향을 알려주면 딱 맞는 메뉴를 추천해 줄게요. 재료, 분위기, 칼로리 등 무엇이든 말해봐!',
  },
]

const buildMessageMarkup = () =>
  chatHistory
    .filter((msg) => msg.role !== 'system')
    .map(
      (msg) => `
        <div class="chat-bubble ${msg.role}">
          <span>${msg.content.replace(/\n/g, '<br/>')}</span>
        </div>
      `,
    )
    .join('')

app.innerHTML = `
  <div class="page">
    <header class="hero">
      <div class="hero-text">
        <h1>Santa's Dinner Chatbot</h1>
        <p>따뜻한 저녁 메뉴가 필요하면 산타에게 물어봐!</p>
      </div>
      <div class="api-status ${apiKey ? 'ok' : 'error'}" id="apiKeyStatus">
        API Key: ${apiKey ? 'Loaded' : 'Missing'}
      </div>
    </header>

    <main class="chat-card">
      <div class="chat-log" id="chatMessages">
        ${buildMessageMarkup()}
      </div>

      <form id="chatForm" class="chat-form">
        <input
          id="userInput"
          name="prompt"
          placeholder="예) 칼로리는 가볍지만 따뜻한 저녁 뭐가 좋을까?"
          autocomplete="off"
        />
        <button type="submit" id="sendBtn">산타에게 물어보기</button>
      </form>
    </main>
  </div>
`

const elements = {
  messages: document.querySelector('#chatMessages'),
  form: document.querySelector('#chatForm'),
  input: document.querySelector('#userInput'),
  sendBtn: document.querySelector('#sendBtn'),
  status: document.querySelector('#apiKeyStatus'),
}

const updateMessages = () => {
  elements.messages.innerHTML = buildMessageMarkup()
  elements.messages.scrollTop = elements.messages.scrollHeight
}

const setLoadingState = (isLoading) => {
  elements.input.disabled = isLoading
  elements.sendBtn.disabled = isLoading
  elements.sendBtn.textContent = isLoading ? '산타가 생각 중...' : '산타에게 물어보기'
}

const addAssistantMessage = (content) => {
  chatHistory.push({ role: 'assistant', content })
  updateMessages()
}

const callChatGPT = async () => {
  if (!apiKey) {
    addAssistantMessage('API Key가 설정되지 않았어요. .env 파일을 확인해 주세요!')
    return
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.7,
        messages: chatHistory,
      }),
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.error?.message || '응답을 가져오지 못했어요.')
    }

    const assistantText =
      data.choices?.[0]?.message?.content?.trim() ||
      '조금 피곤해서 대답을 못 했어요. 다시 시도해 볼까요?'
    addAssistantMessage(assistantText)
  } catch (error) {
    addAssistantMessage(`문제가 발생했어요: ${error.message}`)
  } finally {
    setLoadingState(false)
    elements.input.value = ''
    elements.input.focus()
  }
}

elements.form.addEventListener('submit', (event) => {
  event.preventDefault()
  const userText = elements.input.value.trim()
  if (!userText) return

  chatHistory.push({ role: 'user', content: userText })
  updateMessages()
  setLoadingState(true)
  callChatGPT()
})
