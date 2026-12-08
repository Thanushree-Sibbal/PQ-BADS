import AuditLog from "../models/AuditLog.js";

class AuditService {

  async log({

    user,

    walletAddress,

    action,

    resource,

    status,

    description,

    metadata = {}

  }) {

    return await AuditLog.create({

      user,

      walletAddress,

      action,

      resource,

      status,

      description,

      metadata

    });

  }

}

const auditService = new AuditService();

export default auditService;