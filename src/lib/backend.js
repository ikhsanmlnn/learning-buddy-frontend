import { API_BASE_URL } from '../config';
const API = `${API_BASE_URL}/api`;

let token = null;

export function setToken(t) {
  token = t;
  try { localStorage.setItem("lb_auth", JSON.stringify({ token })); } catch {}
}

export function getToken() {
  if (token) return token;
  try {
    const raw = localStorage.getItem("lb_auth");
    if (raw) token = JSON.parse(raw).token;
  } catch {}
  return token;
}

function authHeaders() {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

async function jfetch(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
      ...authHeaders(),
    },
  });
  if (!res.ok) {
    let text = await res.text();
    try {
      const data = JSON.parse(text);
      text = data.detail || data.message || text;
    } catch (_) {
      // plain text
    }
    throw new Error(text);
  }
  return res.json();
}

export const Backend = {
  // ========================================
  // AUTH
  // ========================================
  async register({ name, email, password }) {
    const data = await jfetch("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) });
    setToken(data.token);
    return data;
  },
  async login({ email, password }) {
    const data = await jfetch("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    setToken(data.token);
    return data;
  },
  logout() {
    token = null;
    try { localStorage.removeItem("lb_auth"); } catch {}
  },

  // ========================================
  // ONBOARDING
  // ========================================
  saveOnboarding(payload) {
    return jfetch("/onboarding", { method: "POST", body: JSON.stringify(payload) });
  },
  onboardingProfile() {
    return jfetch("/onboarding/last");
  },

  // ========================================
  // ASSESSMENT
  // ========================================
  submitAssessment(payload) {
    return jfetch("/assessment/submit", { method: "POST", body: JSON.stringify(payload) });
  },
  assessmentLatest() {
    return jfetch("/assessment/last");
  },

  // ========================================
  // ML BASIC
  // ========================================
  recommendByOnboarding() {
    return jfetch("/recommend/by_onboarding");
  },
  extractSkills(text) {
    return jfetch("/ml/extract_skills", { method: "POST", body: JSON.stringify({ text }) });
  },
  recommendByQuery(query, limit = 6) {
    return jfetch("/ml/recommend_by_query", { method: "POST", body: JSON.stringify({ query, limit }) });
  },

  // ========================================
  // CONVERSATIONS
  // ========================================
  createConversation(title) {
    return jfetch("/conversations", { method: "POST", body: JSON.stringify({ title }) });
  },
  listConversations() {
    return jfetch("/conversations");
  },
  getMessages(cid) {
    return jfetch(`/conversations/${cid}/messages`);
  },
  async sendMessage(cid, text) {
    const data = await jfetch(`/conversations/${cid}/messages`, { method: "POST", body: JSON.stringify({ text }) });
    return data.reply;
  },
  deleteConversation(cid) {
    return jfetch(`/conversations/${cid}`, { method: "DELETE" });
  },

  // ========================================
  // PROGRESS
  // ========================================
  progress(action, { course_id, course_name, subskill, minutes }) {
    return jfetch("/progress", { method: "POST", body: JSON.stringify({ action, course_id, course_name, subskill, minutes }) });
  },
  progressByCourse() {
    return jfetch("/progress/by_course");
  },
  progressSummary(days = 7) {
    return jfetch(`/progress/summary?days=${days}`);
  },

  // ========================================
  // ML ADVANCED - Job Detection & Skills
  // ========================================

  /**
   * Detect Job Role & Skills from user description
   * POST /ml-advanced/detect_job_and_skills
   */
  async detectJobAndSkills(description, topK = 6) {
    return jfetch("/ml-advanced/detect_job_and_skills", {
      method: "POST",
      body: JSON.stringify({ description, top_k: topK })
    });
  },

  /**
   * Generate assessment questions for selected skills
   * POST /ml-advanced/generate_assessment
   */
  async generateAssessment(subskills, totalQuestions = 18) {
    return jfetch("/ml-advanced/generate_assessment", {
      method: "POST",
      body: JSON.stringify({ subskills, total_questions: totalQuestions })
    });
  },

  /**
   * Submit assessment answers and get results
   * POST /ml-advanced/submit_assessment
   */
  async submitAssessmentAdvanced(answers, assessmentId = null) {
    return jfetch("/ml-advanced/submit_assessment", {
      method: "POST",
      body: JSON.stringify({ answers, assessment_id: assessmentId })
    });
  },

  /**
   * Get course recommendations using Sentence Transformer
   * POST /ml-advanced/recommend_courses_st
   */
  async recommendCoursesST(userInput, userLevel = null, topK = 10) {
    return jfetch("/ml-advanced/recommend_courses_st", {
      method: "POST",
      body: JSON.stringify({ user_input: userInput, user_level: userLevel, top_k: topK })
    });
  },

  /**
   * ✅ NEW: Get recommended courses (alias untuk recommendCoursesST)
   * POST /ml-advanced/recommend_courses
   * 
   * Example:
   * Backend.getRecommendedCourses("Data Scientist", "Beginner", 5)
   * Backend.getRecommendedCourses("Python", null, 10)
   */
  async getRecommendedCourses(query, level = null, topK = 5) {
    console.log("🔍 Calling getRecommendedCourses...");
    console.log(`   Query: "${query}", Level: ${level}, Top: ${topK}`);
    
    try {
      const result = await jfetch("/ml-advanced/recommend_courses", {
        method: "POST",
        body: JSON.stringify({ 
          user_input: query, 
          user_level: level, 
          top_k: topK 
        })
      });
      
      console.log("✅ getRecommendedCourses result:", result);
      return result;
    } catch (error) {
      console.error("❌ getRecommendedCourses error:", error);
      throw error;
    }
  },

  /**
   * Get student progress by email
   * POST /ml-advanced/progress_by_email
   */
  async getProgressByEmail(email) {
    return jfetch("/ml-advanced/progress_by_email", {
      method: "POST",
      body: JSON.stringify({ email })
    });
  },

  /**
   * Get all students progress
   * GET /ml-advanced/all_students_progress
   */
  async getAllStudentsProgress() {
    return jfetch("/ml-advanced/all_students_progress");
  },

  /**
   * Predict next skills to learn
   * POST /ml-advanced/predict_next_skills
   */
  async predictNextSkills(query, topN = 5) {
    return jfetch("/ml-advanced/predict_next_skills", {
      method: "POST",
      body: JSON.stringify({ query, top_n: topN })
    });
  },

  /**
   * Generate complete learning strategy with roadmap
   * POST /ml-advanced/generate_learning_strategy
   */
  async generateLearningStrategy(query, goal = null, topN = 5) {
    return jfetch("/ml-advanced/generate_learning_strategy", {
      method: "POST",
      body: JSON.stringify({ query, goal, top_n: topN })
    });
  },

  /**
   * Generate learning strategy directly from skill list
   * POST /ml-advanced/generate_strategy_direct
   */
  async generateStrategyDirect(nextSkills, goal = null) {
    return jfetch("/ml-advanced/generate_strategy_direct", {
      method: "POST",
      body: JSON.stringify({ next_skills: nextSkills, goal })
    });
  },

  // ========================================
  // PERSONAL LEARNING ASSISTANT
  // ========================================

  /**
   * Get predicted skills for current logged-in user
   * POST /ml-advanced/predict_my_skills
   */
  async predictMySkills() {
    console.log("📄 Calling predict_my_skills...");
    try {
      const result = await jfetch("/ml-advanced/predict_my_skills", {
        method: "POST"
      });
      console.log("✅ predict_my_skills result:", result);
      return result;
    } catch (error) {
      console.error("❌ predict_my_skills error:", error);
      throw error;
    }
  },

  /**
   * Get personal learning recommendation based on user progress
   * POST /ml-advanced/my_learning_recommendation
   */
  async getMyLearningRecommendation() {
    console.log("📄 Calling my_learning_recommendation...");
    try {
      const result = await jfetch("/ml-advanced/my_learning_recommendation", {
        method: "POST"
      });
      console.log("✅ my_learning_recommendation result:", result);
      return result;
    } catch (error) {
      console.error("❌ my_learning_recommendation error:", error);
      throw error;
    }
  },

  // ========================================
  // WEEKLY STUDY PLAN
  // ========================================

  /**
   * Get weekly study plan for logged-in user
   * POST /ml-advanced/my_weekly_study_plan
   */
  async getMyWeeklyStudyPlan(weeks = 4) {
    console.log("📅 Calling my_weekly_study_plan...");
    try {
      const result = await jfetch("/ml-advanced/my_weekly_study_plan", {
        method: "POST",
        body: JSON.stringify({ weeks })
      });
      console.log("✅ my_weekly_study_plan result:", result);
      return result;
    } catch (error) {
      console.error("❌ my_weekly_study_plan error:", error);
      throw error;
    }
  },

  /**
   * Get all students' weekly study plans
   * GET /ml-advanced/all_weekly_study_plans?weeks=4
   */
  async getAllWeeklyStudyPlans(weeks = 4) {
    console.log("📅 Calling all_weekly_study_plans...");
    try {
      const result = await jfetch(`/ml-advanced/all_weekly_study_plans?weeks=${weeks}`);
      console.log("✅ all_weekly_study_plans result:", result);
      return result;
    } catch (error) {
      console.error("❌ all_weekly_study_plans error:", error);
      throw error;
    }
  },

  // ========================================
  // COMPLETE LEARNING STRATEGY
  // ========================================

  /**
   * Generate learning strategy from natural language query (ONE-STEP!)
   * POST /ml-advanced/generate_strategy_from_query
   * 
   * Example:
   * Backend.generateStrategyFromQuery("sehabis HTML, CSS apa lagi yang harus dipelajari?")
   */
  async generateStrategyFromQuery(query) {
    console.log("🎯 Calling generate_strategy_from_query...");
    try {
      const result = await jfetch("/ml-advanced/generate_strategy_from_query", {
        method: "POST",
        body: JSON.stringify({ query })
      });
      console.log("✅ generate_strategy_from_query result:", result);
      return result;
    } catch (error) {
      console.error("❌ generate_strategy_from_query error:", error);
      throw error;
    }
  },

  /**
   * Generate learning strategy for logged-in user (auto-detect skills, NO GOAL)
   * POST /ml-advanced/my_learning_strategy
   * 
   * Flow: SkillPredictor → RoadmapGenerator → LearningStrategy
   */
  async getMyLearningStrategy() {
    console.log("🎯 Calling my_learning_strategy...");
    try {
      const result = await jfetch("/ml-advanced/my_learning_strategy", {
        method: "POST"
      });
      console.log("✅ my_learning_strategy result:", result);
      return result;
    } catch (error) {
      console.error("❌ my_learning_strategy error:", error);
      throw error;
    }
  },

  // ========================================
  // ROADMAP PROGRESS
  // ========================================

  /**
   * Get personal roadmap untuk user yang sedang login
   * GET /ml-advanced/my_roadmap
   */
  async getMyRoadmap() {
    console.log("🗺️ Calling my_roadmap...");
    try {
      const result = await jfetch("/ml-advanced/my_roadmap", {
        method: "GET"
      });
      console.log("✅ my_roadmap result:", result);
      return result;
    } catch (error) {
      console.error("❌ my_roadmap error:", error);
      throw error;
    }
  },

  /**
   * Get roadmap by email (Admin use)
   * POST /ml-advanced/roadmap_by_email
   */
  async getRoadmapByEmail(email) {
    console.log("🗺️ Calling roadmap_by_email...");
    try {
      const result = await jfetch("/ml-advanced/roadmap_by_email", {
        method: "POST",
        body: JSON.stringify({ email })
      });
      console.log("✅ roadmap_by_email result:", result);
      return result;
    } catch (error) {
      console.error("❌ roadmap_by_email error:", error);
      throw error;
    }
  },

  /**
   * Get all roadmaps (Admin use)
   * GET /ml-advanced/all_roadmaps
   */
  async getAllRoadmaps() {
    console.log("🗺️ Calling all_roadmaps...");
    try {
      const result = await jfetch("/ml-advanced/all_roadmaps", {
        method: "GET"
      });
      console.log("✅ all_roadmaps result:", result);
      return result;
    } catch (error) {
      console.error("❌ all_roadmaps error:", error);
      throw error;
    }
  },

  // ========================================
  // DICODING API - LEARNING PATHS & COURSES
  // ========================================

  /**
   * Get all learning paths dari Dicoding API
   * GET /ml-advanced/learning_paths
   */
  async getLearningPaths() {
    console.log("📚 Calling learning_paths...");
    try {
      const result = await jfetch("/ml-advanced/learning_paths", {
        method: "GET"
      });
      console.log("✅ learning_paths result:", result);
      return result;
    } catch (error) {
      console.error("❌ learning_paths error:", error);
      throw error;
    }
  },

  /**
   * Get courses dari Dicoding API
   * GET /ml-advanced/courses?learning_path_id=1
   */
  async getCourses(learningPathId = null) {
    console.log("📚 Calling courses...");
    try {
      const url = learningPathId 
        ? `/ml-advanced/courses?learning_path_id=${learningPathId}`
        : "/ml-advanced/courses";
      
      const result = await jfetch(url, { method: "GET" });
      console.log("✅ courses result:", result);
      return result;
    } catch (error) {
      console.error("❌ courses error:", error);
      throw error;
    }
  },

  /**
   * Get course levels dari Dicoding API
   * GET /ml-advanced/course_levels
   */
  async getCourseLevels() {
    console.log("📊 Calling course_levels...");
    try {
      const result = await jfetch("/ml-advanced/course_levels", {
        method: "GET"
      });
      console.log("✅ course_levels result:", result);
      return result;
    } catch (error) {
      console.error("❌ course_levels error:", error);
      throw error;
    }
  },

  /**
   * Search courses by query
   * POST /ml-advanced/search_courses
   */
  async searchCourses(query, level = null, learningPath = null, limit = 20) {
    console.log("🔍 Calling search_courses...");
    try {
      const result = await jfetch("/ml-advanced/search_courses", {
        method: "POST",
        body: JSON.stringify({ 
          query, 
          level, 
          learning_path: learningPath, 
          limit 
        })
      });
      console.log("✅ search_courses result:", result);
      return result;
    } catch (error) {
      console.error("❌ search_courses error:", error);
      throw error;
    }
  },

  /**
   * Get personalized course recommendations for logged-in user
   * GET /ml-advanced/my_recommended_courses?top_k=10
   */
  async getMyRecommendedCourses(topK = 10) {
    console.log("🎯 Calling my_recommended_courses...");
    try {
      const result = await jfetch(`/ml-advanced/my_recommended_courses?top_k=${topK}`, {
        method: "GET"
      });
      console.log("✅ my_recommended_courses result:", result);
      return result;
    } catch (error) {
      console.error("❌ my_recommended_courses error:", error);
      throw error;
    }
  },

  /**
   * Refresh course recommender cache
   * POST /ml-advanced/refresh_course_cache
   */
  async refreshCourseCache() {
    console.log("🔄 Calling refresh_course_cache...");
    try {
      const result = await jfetch("/ml-advanced/refresh_course_cache", {
        method: "POST"
      });
      console.log("✅ refresh_course_cache result:", result);
      return result;
    } catch (error) {
      console.error("❌ refresh_course_cache error:", error);
      throw error;
    }
  }
};