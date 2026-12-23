const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

// One-time codes for "Forgot password". Only a bcrypt hash of the code is stored.
const PasswordResetOtp = sequelize.define(
  "PasswordResetOtp",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
    },
    code_hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    attempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    used_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "password_reset_otps",
    timestamps: true,
    underscored: true,
    indexes: [{ fields: ["user_id", "used_at"] }],
  }
);

module.exports = PasswordResetOtp;
