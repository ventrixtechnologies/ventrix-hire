const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

// The resume file a candidate attached to an application, kept so the
// recruiter can open it. Stored in the database because Render's disk is
// wiped on every deploy.
const ApplicationResume = sequelize.define(
  "ApplicationResume",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    application_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    file_name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    mime_type: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    size_bytes: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    sha256: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    data: {
      type: DataTypes.BLOB("medium"),
      allowNull: false,
    },
  },
  {
    tableName: "application_resumes",
    timestamps: true,
    underscored: true,
  }
);

module.exports = ApplicationResume;
