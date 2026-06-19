const History = require('../models/History');

/**
 * Log aktivitas user ke database
 * @param {Object} params
 * @param {String} params.userId - ID user dari JWT
 * @param {String} params.userName - Nama user dari JWT
 * @param {String} params.userNopeg - NOPEG user dari JWT
 * @param {String} params.userRole - Role user dari JWT
 * @param {String} params.activity - Jenis aktivitas (IMPORT_FILE, EXPORT_FILE, dll)
 * @param {String} params.description - Deskripsi aktivitas
 * @param {Object} params.details - Detail tambahan (optional)
 * @returns {Promise<Object>} Record history yang dibuat
 */
async function logActivity({
  userId,
  userName,
  userNopeg,
  userRole,
  activity,
  description,
  details = {}
}) {
  try {
    const history = await History.create({
      userId,
      userName,
      userNopeg,
      userRole,
      activity,
      description,
      details,
      createdAt: new Date()
    });
    return history;
  } catch (err) {
    console.error('Error logging activity:', err);
    // Jangan throw error agar tidak mengganggu business logic
    return null;
  }
}

/**
 * Extract user info dari JWT token yang sudah di-verify
 * @param {Object} req - Express request object
 * @returns {Object} User info untuk logging
 */
function extractUserInfo(req) {
  return {
    userId: req.user?.id,
    userName: req.user?.nama,
    userNopeg: req.user?.nopeg,
    userRole: req.user?.role
  };
}

module.exports = {
  logActivity,
  extractUserInfo
};
