# Moklu Engineering Docs / 工程文档

This folder **extends** the existing in-app guides under [help/](./help/) rather than replacing them.

| File | Purpose |
| --- | --- |
| [development-plan.md](./development-plan.md) | 从 v0.1 到 v1.0 正式商用的阶段路线、范围、质量关卡和维护约定 |
| [benchmark-plan.md](./benchmark-plan.md) | 测量方法、性能预算（暂定）、导出质量、安全、浏览器兼容性、数据与 CI 策略 |
| [cloudflare-response-headers.md](./cloudflare-response-headers.md) | 边缘 CSP（含 `'wasm-unsafe-eval'` 安全边界）、安全响应头同步、功能边界说明、Railpack 迁移与 Healthcheck 指南 |
| [local-onnx-models.md](./local-onnx-models.md) | 按需分片本地 ONNX 模型（`LaMa` 无痕擦除与 `Depth Anything V2 Small` 景深）切分校验、同源托管、边缘缓存与版本升级运行手册 |
| [analytics.md](./analytics.md) | Cloudflare Web Analytics 与同源零 PII 漏斗统计（`/_telemetry` + D1 `moklu-funnel`）说明 |
| [deployment-release.md](./deployment-release.md) | 部署、回滚与发布运行手册 |
| [release-checklist.md](./release-checklist.md) | 持续更新的 RC/GA 发布前验收清单 |
| [help/](./help/) | 编辑器功能操作指南（沿用已有文档） |

## 文档维护约定

- 根目录 [README.md](../README.md) 面向公开用户与开源贡献者，聚焦当前主干已发布的功能矩阵、隐私边界与本地开发命令。
- 本目录沉淀架构设计、安全响应头（CSP）、本地 ONNX 分片托管、性能基线、部署回滚与发布验收等工程运行手册。
- 性能指标与验收表中的目标值不替代实测结果；每次架构或里程碑改动应同步更新对应工程手册，避免文档与主干代码脱节。
