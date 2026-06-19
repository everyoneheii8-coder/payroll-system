import axios from 'axios'

/**
 * Axios instance dengan interceptor otomatis menambahkan token ke header
 * Token diambil dari localStorage dengan key 'token'
 */

// Setup interceptor untuk request
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Setup interceptor untuk response error
axios.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    // Handle 401 Unauthorized - token expired atau invalid
    if (error.response?.status === 401) {
      console.warn('Token tidak valid atau expired. Redirect ke login...')
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('role')
      window.location.href = '/'
    }
    return Promise.reject(error)
  }
)

export default axios
