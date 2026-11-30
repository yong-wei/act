## MODIFIED Requirements

### Requirement: Role navigation is centrally defined
The system SHALL define role-specific navigation entries through a central schema rather than page-local header lists, and SHALL bind the student「学习路径」primary destination to `/learning-path` while exposing「自适应练习」under `/interactive-learning/adaptive-practice`.

#### Scenario: Student navigation is rendered
- **WHEN** a student page renders primary navigation
- **THEN** it SHALL expose the configured student entries in the canonical first-level order: 首页, 知识资源, 互动学习, 学习路径, 竞技场, 虚拟仿真, 控制工作台, 个人中心
- **AND** the「学习路径」entry SHALL target `/learning-path` rather than `/assessment/adaptive-practice`
- **AND** the collapsed desktop rail MAY show icons only, but the expanded rail, accessible names, focus order, and active state SHALL preserve the same order and labels
- **AND** 个人中心 SHALL be treated as account and learner-record reachability rather than a core learning product module
- **AND** Data Center SHALL NOT be visible as a student core, review, or fallback navigation destination.

### Requirement: Student intent groups drive commercial entry surfaces
The platform SHALL expose student destinations through the learning-intent groups learn, practice, challenge, experiment, review, and account/profile, routing path exploration to `/learning-path` and standalone adaptive quiz practice to `/interactive-learning/adaptive-practice` inside Interactive Learning alongside 互动讲义 and 互动课程.

#### Scenario: Homepage or student cockpit renders commercial entries
- **WHEN** homepage or student cockpit renders primary product destinations
- **THEN** the visible grouping or ordering SHALL follow student intent groups
- **AND** implementation module names SHALL NOT be the only hierarchy used to organize the page
- **AND** the practice intent group SHALL reference `/learning-path` and `/interactive-learning/adaptive-practice` without referencing the retired `/assessment/adaptive-practice` path.

#### Scenario: Interactive learning hub exposes adaptive practice sibling entry
- **WHEN** `/interactive-learning` renders product destinations
- **THEN** it SHALL expose「自适应练习」(`/interactive-learning/adaptive-practice`) as a sibling entry alongside「互动讲义」and「互动课程」.
