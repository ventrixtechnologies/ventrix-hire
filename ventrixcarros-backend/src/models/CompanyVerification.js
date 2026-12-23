const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

// Proof that a company is real, checked before it can pay for a plan.
// status: pending (waiting for an admin), approved, rejected.
// method: gstin (passed the automatic GSTIN checks), udyam (admin checked it),
// legacy (company existed before verification was added), admin (approved by hand).
const CompanyVerification = sequelize.define(
  "CompanyVerification",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    company_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      references: {
        model: "companies",
        key: "id",
      },
    },
    state_code: {
      type: DataTypes.STRING(2),
      allowNull: true,
    },
    gstin: {
      type: DataTypes.STRING(15),
      allowNull: true,
    },
    udyam_number: {
      type: DataTypes.STRING(19),
      allowNull: true,
    },
    method: {
      type: DataTypes.ENUM("gstin", "udyam", "legacy", "admin"),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      allowNull: false,
      defaultValue: "pending",
    },
    checks: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    note: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    submitted_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    reviewed_by: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    reviewed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "company_verifications",
    timestamps: true,
    underscored: true,
    indexes: [{ fields: ["status"] }],
  }
);

module.exports = CompanyVerification;
