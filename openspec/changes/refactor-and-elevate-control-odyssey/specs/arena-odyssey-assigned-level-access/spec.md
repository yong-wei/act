## MODIFIED Requirements

### Requirement: Temporary access does not advance ordinary Odyssey progression
系统 SHALL 彻底隔离有效 Arena 指派运行与普通奥德赛成长体系：Arena 官方评定不仅 MUST NOT 增加普通积分、更新 `tierProgress` 或解锁后续普通关卡，MUST NOT 进入普通关卡匿名排行榜（`arenaAssigned = false`），且任务简报页 MUST 明确锁定 `AUTO` 模式、固定控制参数与任务硬件配置，同时通过单点 `JourneyCompanionBar` 在通关后即时刷新顶栏官方分。

#### Scenario: Completing an assigned locked level
- **WHEN** 学生完成一次有效的 Arena 指派控制奥德赛运行
- **THEN** 系统 MUST 持久化 `SimulationRun`/`SimulationTrace` 与标记 `arenaAssigned = true` 的 `ControlOdysseyRun` 并通过官方评定桥接提交，立即派发同步刷新事件更新顶栏 Arena 官方分
- **AND** 系统 MUST NOT 增加普通奥德赛积分、更新 `tierProgress`、解锁后续普通关卡或将该次运行写入普通关卡排行榜。
