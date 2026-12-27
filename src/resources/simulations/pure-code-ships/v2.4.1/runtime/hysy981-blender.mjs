import * as R from "three";
import { q as h0, r as g0, b as D0, t as M0, u as R0, v as O0, T as B, a as N0, m as I0, s as T0, g as a0, w as Y, o as $0, S as o0, x as L0, y as C0, z as G0, A as F0, B as b0, C as H0, D as j, E as V0, F as z0, G as s0, H as W0, I as Z0, J as U0, i as B0, k as Y0, P as k0, l as X0, e as j0, n as q0 } from "./chunks/teachingInternalsKit-DTzMJLD0.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
const J0 = { value: 114.07, unit: "m", measurement: "每具浮筒纵向最大长度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "normal hull", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, K0 = { value: 20.12, unit: "m", measurement: "每具浮筒中体横宽", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "midbody", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.02, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, Q0 = { value: 8.54, unit: "m", measurement: "浮筒中体自底至顶的高度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "midbody", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, e1 = { value: 2.13, unit: "m", measurement: "浮筒中体横剖面角部半径；不是平面艏端半径", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "midbody", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, t1 = { value: 58.56, unit: "m", measurement: "左右浮筒中心线间距，采用同源柱网横距", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "symmetric hull", source_ref_ids: ["DP2016"], source_confidence: "DERIVED_DESIGN", uncertainty_plus_minus: 0.05, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, o1 = { value: 12, unit: "m", measurement: "浮筒端部过渡纵向长度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "unseen terminal shape", source_ref_ids: ["DESIGN"], source_confidence: "DESIGN_APPROXIMATION", uncertainty_plus_minus: 4, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, n1 = { value: 0.32, unit: "ratio", measurement: "浮筒端部半宽缩减比例", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "unseen terminal shape", source_ref_ids: ["DESIGN"], source_confidence: "DESIGN_APPROXIMATION", uncertainty_plus_minus: 0.15, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, a1 = { value: 1, unit: "m", measurement: "浮筒端部底面相对中体抬升", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "unseen terminal shape", source_ref_ids: ["DESIGN"], source_confidence: "DESIGN_APPROXIMATION", uncertainty_plus_minus: 0.6, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, s1 = { value: 58.56, unit: "m", measurement: "前后立柱中心距", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "column grid", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, i1 = { value: 17.385, unit: "m", measurement: "立柱中段正方截面的纵长与横宽", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "mid column", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, r1 = { value: 17.385, unit: "m", measurement: "立柱底部沿X的长度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "column base", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, c1 = { value: 15.86, unit: "m", measurement: "立柱底部沿Y的宽度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "column base", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, l1 = { value: 2, unit: "m", measurement: "立柱截面的八边形倒角长度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "design profile", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 0.8, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, _1 = { value: 5, unit: "m", measurement: "基部到中段截面的过渡高度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "above pontoon top", source_ref_ids: ["DESIGN"], source_confidence: "DESIGN_APPROXIMATION", uncertainty_plus_minus: 2.5, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, d1 = { value: 19, unit: "m", measurement: "作业水线至浮筒底部的垂距", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "operating/drilling", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, u1 = { value: 8.2, unit: "m", measurement: "正常航行水线至浮筒底部的垂距", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "normal transit", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, m1 = { value: 12.5, unit: "m", measurement: "深航水线至浮筒底部的垂距", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "deep transit", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, p1 = { value: 16, unit: "m", measurement: "生存工况水线至浮筒底部的垂距", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "survival", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, f1 = { value: 30, unit: "m", measurement: "上部箱体底部标高", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "baseline interpreted as pontoon bottom", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, h1 = { value: 38.6, unit: "m", measurement: "主甲板标高", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "baseline interpreted as pontoon bottom", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, g1 = { value: 82, unit: "m", measurement: "上部主箱体设计纵长，不是浮筒长114.07", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "main deck outer box", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 5, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, D1 = { value: 80, unit: "m", measurement: "主箱体设计横宽，不等同宣传总宽89", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "main deck outer box", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 5, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, b1 = { value: 1.8, unit: "m", measurement: "上部箱体平面转角长度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "outer deck outline", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 1, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, y1 = { value: 4.2, unit: "m", measurement: "中间可见层相对箱体底的高度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "upper hull", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 1, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, v1 = { value: 10, unit: "count", measurement: "每侧可见主桁架分段的设计数量", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "side truss", source_ref_ids: ["SWS01"], source_confidence: "DESIGN_APPROXIMATION", uncertainty_plus_minus: 2, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, E1 = { value: 39.0144, unit: "m", measurement: "月池128ft换算的纵向开口长度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "document specifies 128ft; XY orientation assumed", source_ref_ids: ["COSL2014"], source_confidence: "SINGLE_SOURCE_PROVISIONAL", uncertainty_plus_minus: 0.3, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, S1 = { value: 15.60576, unit: "m", measurement: "月池51.2ft换算的横向开口宽度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "document specifies 51.2ft; center assumed at drill axis", source_ref_ids: ["COSL2014"], source_confidence: "SINGLE_SOURCE_PROVISIONAL", uncertainty_plus_minus: 0.3, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, x1 = { value: 22, unit: "m", measurement: "钻台相对主甲板的架高", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "drill floor deck", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 2, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY", design_revision_reason: "SWS01 camera-only registration exposed incorrect vertical hierarchy; corrected candidate allocation, not a new measured engineering value" }, A1 = { value: 24, unit: "m", measurement: "钻台局部纵向包络", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "derrick base", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 3, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, O1 = { value: 23, unit: "m", measurement: "钻台局部横向包络", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "derrick base", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 3, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, $1 = { value: 17.5, unit: "m", measurement: "井架四腿底部中心方格边长", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "drill floor", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 2, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, w1 = { value: 3.5, unit: "m", measurement: "井架冠部方格边长", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "crown", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 0.7, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, P1 = { value: 71, unit: "m", measurement: "钻台至冠部的设计分配高度；与细桅合计对齐报道137.8m总高目标，局部比例为估测", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "mast excluded; height datum remains approximate", source_ref_ids: ["SWS01", "HEIGHT2012"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 6, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY", design_revision_reason: "SWS01 camera-only registration exposed incorrect vertical hierarchy; corrected candidate allocation, not a new measured engineering value" }, M1 = { value: 9, unit: "count", measurement: "井架垂向主节间数量", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "visible lattice", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 1, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, R1 = { value: 6.2, unit: "m", measurement: "冠部细桅高", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "above crown", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 2, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, N1 = { value: 0.43, unit: "ratio", measurement: "标识板中心在钻台至冠部高度的相对位置", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "derrick", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 0.04, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, I1 = { value: 5.3, unit: "m", measurement: "标识板垂向高度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "derrick", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 1, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, T1 = { value: 27, unit: "m", measurement: "生活楼中心的X位置", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "forward accommodation", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 5, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, L1 = { value: -5, unit: "m", measurement: "生活楼中心的Y位置", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "native port positive", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 6, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, C1 = { value: 22, unit: "m", measurement: "生活楼纵长", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "main envelope", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 4, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, G1 = { value: 48, unit: "m", measurement: "生活楼横宽", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "main envelope", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 6, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, F1 = { value: 3.2, unit: "m", measurement: "生活楼设计层高", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "floor to floor", source_ref_ids: ["DESIGN"], source_confidence: "DESIGN_APPROXIMATION", uncertainty_plus_minus: 0.4, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, H1 = { value: 2, unit: "count", measurement: "生活楼外形层数", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "visible external massing", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 1, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY", design_revision_reason: "SWS01 camera-only registration exposed incorrect vertical hierarchy; corrected candidate allocation, not a new measured engineering value" }, V1 = { value: 40, unit: "m", measurement: "直升机甲板中心X位置", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "forward cantilever", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 4, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY", design_revision_reason: "SWS01 camera-only registration exposed incorrect vertical hierarchy; corrected candidate allocation, not a new measured engineering value" }, z1 = { value: -27, unit: "m", measurement: "直升机甲板中心Y位置", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "starboard side provisional registration", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 5, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, W1 = { value: 6.4, unit: "m", measurement: "直升机甲板相对主甲板高度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "landing surface", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 2, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY", design_revision_reason: "SWS01 camera-only registration exposed incorrect vertical hierarchy; corrected candidate allocation, not a new measured engineering value" }, Z1 = { value: 27, unit: "m", measurement: "八边形直升机甲板外接圆直径", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "not certified D-value", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 3, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, U1 = { value: 6.2, unit: "m", measurement: "主吊机变幅支点相对主甲板高度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "pedestal", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 1.5, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, B1 = { value: 2.4, unit: "m", measurement: "主吊机收臂轮廓宽", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "stowed envelope only", source_ref_ids: ["SWS01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 0.8, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, Y1 = { value: 3.6, unit: "m", measurement: "推进器桨直径", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "propeller; nozzle outer diameter separately estimated", source_ref_ids: ["DP2016"], source_confidence: "PUBLISHED_ENGINEERING", uncertainty_plus_minus: 0.01, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, k1 = { value: 2.8, unit: "m", measurement: "推进器桨轴中心在浮筒底之下的距离", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "vertical position unknown", source_ref_ids: ["DESIGN"], source_confidence: "DESIGN_APPROXIMATION", uncertainty_plus_minus: 0.8, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, X1 = { value: 2, unit: "m", measurement: "推进器导管轴向长度", datum: "DWL at native Z=0; baseline at Z=-operating_draft", condition: "nozzle envelope", source_ref_ids: ["DESIGN"], source_confidence: "DESIGN_APPROXIMATION", uncertainty_plus_minus: 0.5, uncertainty_kind: "modeling allowance, not a statistical confidence interval", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, j1 = { value: 11.3, unit: "m", measurement: "浮筒间横撑中心标高", datum: "pontoon bottom baseline", condition: "floatout photograph; lower hull", source_ref_ids: ["YARD01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 1, uncertainty_kind: "modeling allowance, not statistical", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, q1 = { value: 2.4, unit: "m", measurement: "横撑纵向厚度", datum: "pontoon bottom baseline", condition: "floatout photograph; lower hull", source_ref_ids: ["YARD01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 0.7, uncertainty_kind: "modeling allowance, not statistical", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, J1 = { value: 2.4, unit: "m", measurement: "横撑垂向厚度", datum: "pontoon bottom baseline", condition: "floatout photograph; lower hull", source_ref_ids: ["YARD01"], source_confidence: "PHOTO_INFERRED", uncertainty_plus_minus: 0.7, uncertainty_kind: "modeling allowance, not statistical", decision_status: "ADOPTED_FOR_G01_CANDIDATE", implementation_status: "G01_CURVES_ONLY" }, K1 = {
  pontoon_length: J0,
  pontoon_width: K0,
  pontoon_depth: Q0,
  pontoon_midbody_radius: e1,
  pontoon_center_spacing: t1,
  pontoon_end_transition: o1,
  pontoon_end_width_reduction: n1,
  pontoon_end_bottom_rise: a1,
  column_longitudinal_spacing: s1,
  column_width: i1,
  column_base_length: r1,
  column_base_width: c1,
  column_chamfer: l1,
  column_transition_height: _1,
  operating_draft: d1,
  transit_draft: u1,
  deep_transit_draft: m1,
  survival_draft: p1,
  deck_underside_baseline: f1,
  main_deck_baseline: h1,
  deck_length: g1,
  deck_width: D1,
  deck_corner_chamfer: b1,
  deck_intermediate_above_underside: y1,
  deck_truss_bays: v1,
  moonpool_length: E1,
  moonpool_width: S1,
  drill_floor_above_main: x1,
  drill_floor_length: A1,
  drill_floor_width: O1,
  derrick_base_width: $1,
  derrick_crown_width: w1,
  derrick_height: P1,
  derrick_bays: M1,
  derrick_mast_height: R1,
  derrick_nameplate_fraction: N1,
  derrick_nameplate_height: I1,
  accommodation_x: T1,
  accommodation_y: L1,
  accommodation_length: C1,
  accommodation_width: G1,
  accommodation_storey_height: F1,
  accommodation_storeys: H1,
  helideck_x: V1,
  helideck_y: z1,
  helideck_above_main: W1,
  helideck_diameter: Z1,
  crane_pivot_above_main: U1,
  crane_boom_width: B1,
  thruster_propeller_diameter: Y1,
  thruster_axis_below_keel: k1,
  thruster_nozzle_length: X1,
  cross_brace_center_baseline: j1,
  cross_brace_width: q1,
  cross_brace_depth: J1
}, Q1 = [{ component_id: "crane_port", type: "crane", xy_m: [-27, 25], stowed_boom_elevation_deg: 70, boom_azimuth_deg: 165, boom_length_m: 51.8, rated_load_t: 100, location_status: "PHOTO_INFERRED", boom_length_status: "PHOTO_INFERRED", kinematic_type: "luffing_lattice_boom; folded appearance envelope only", mast_height_m: 19, pose_note: "G01 deployed envelope; not the exact SWS01 photo pose. Length and mechanism details remain provisional." }, { component_id: "crane_starboard", type: "crane", xy_m: [12, -29], stowed_boom_elevation_deg: 70, boom_azimuth_deg: -30, boom_length_m: 51.8, rated_load_t: 100, location_status: "PHOTO_INFERRED", boom_length_status: "PHOTO_INFERRED", kinematic_type: "luffing_lattice_boom; folded appearance envelope only", mast_height_m: 19, pose_note: "G01 deployed envelope; not the exact SWS01 photo pose. Length and mechanism details remain provisional." }, { component_id: "crane_auxiliary", type: "crane", xy_m: [-29, -22], stowed_boom_elevation_deg: 45, boom_azimuth_deg: 180, boom_length_m: 14, rated_load_t: 55, location_status: "DESIGN_APPROXIMATION; count from COSL2014, no exact photo mapping", boom_length_status: "DESIGN_APPROXIMATION", kinematic_type: "teaching envelope, not an identified real crane", mast_height_m: 5, pose_note: "G01 deployed envelope; not the exact SWS01 photo pose. Length and mechanism details remain provisional." }, { component_id: "process_riser", type: "process", xy_m: [-5, -19], envelope_m: [22, 6, 7], vessel_count: 10, location_status: "PHOTO_INFERRED", equipment_identity: "vertical service-vessel group; exact function unknown" }, { component_id: "process_pipe_rack", type: "process", xy_m: [-25, -2], envelope_m: [16, 14, 4], vessel_count: 0, location_status: "PHOTO_INFERRED", equipment_identity: "pipe-handling zone; no invented vessel count" }, { component_id: "lifeboat_1", type: "lifeboat", xy_m: [25, -38], envelope_m: [10, 3.4, 3.2], location_status: "PHOTO_INFERRED" }, { component_id: "lifeboat_2", type: "lifeboat", xy_m: [12, -38], envelope_m: [10, 3.4, 3.2], location_status: "DESIGN_APPROXIMATION" }, { component_id: "lifeboat_3", type: "lifeboat", xy_m: [25, 38], envelope_m: [10, 3.4, 3.2], location_status: "DESIGN_APPROXIMATION" }, { component_id: "lifeboat_4", type: "lifeboat", xy_m: [12, 38], envelope_m: [10, 3.4, 3.2], location_status: "DESIGN_APPROXIMATION" }], e2 = [{ id: 1, source_xy_m: [46.4, 23.8], native_xy_m: [46.4, -23.8], source_ref_ids: ["DP2016"], source_region: "page 7 Fig.10 table; page 2 Fig.2 axes", azimuth_range_deg: [0, 360], shaft_max_rpm: 181, motor_max_rpm: 600, status: "XY_DOCUMENTED; Z_AND_LOCAL_SHAPE_DESIGN_APPROXIMATION" }, { id: 2, source_xy_m: [46.4, 34.8], native_xy_m: [46.4, -34.8], source_ref_ids: ["DP2016"], source_region: "page 7 Fig.10 table; page 2 Fig.2 axes", azimuth_range_deg: [0, 360], shaft_max_rpm: 181, motor_max_rpm: 600, status: "XY_DOCUMENTED; Z_AND_LOCAL_SHAPE_DESIGN_APPROXIMATION" }, { id: 3, source_xy_m: [-46.4, 34.8], native_xy_m: [-46.4, -34.8], source_ref_ids: ["DP2016"], source_region: "page 7 Fig.10 table; page 2 Fig.2 axes", azimuth_range_deg: [0, 360], shaft_max_rpm: 181, motor_max_rpm: 600, status: "XY_DOCUMENTED; Z_AND_LOCAL_SHAPE_DESIGN_APPROXIMATION" }, { id: 4, source_xy_m: [-46.4, 23.8], native_xy_m: [-46.4, -23.8], source_ref_ids: ["DP2016"], source_region: "page 7 Fig.10 table; page 2 Fig.2 axes", azimuth_range_deg: [0, 360], shaft_max_rpm: 181, motor_max_rpm: 600, status: "XY_DOCUMENTED; Z_AND_LOCAL_SHAPE_DESIGN_APPROXIMATION" }, { id: 5, source_xy_m: [-46.4, -23.8], native_xy_m: [-46.4, 23.8], source_ref_ids: ["DP2016"], source_region: "page 7 Fig.10 table; page 2 Fig.2 axes", azimuth_range_deg: [0, 360], shaft_max_rpm: 181, motor_max_rpm: 600, status: "XY_DOCUMENTED; Z_AND_LOCAL_SHAPE_DESIGN_APPROXIMATION" }, { id: 6, source_xy_m: [-46.4, -34.8], native_xy_m: [-46.4, 34.8], source_ref_ids: ["DP2016"], source_region: "page 7 Fig.10 table; page 2 Fig.2 axes", azimuth_range_deg: [0, 360], shaft_max_rpm: 181, motor_max_rpm: 600, status: "XY_DOCUMENTED; Z_AND_LOCAL_SHAPE_DESIGN_APPROXIMATION" }, { id: 7, source_xy_m: [46.4, -34.8], native_xy_m: [46.4, 34.8], source_ref_ids: ["DP2016"], source_region: "page 7 Fig.10 table; page 2 Fig.2 axes", azimuth_range_deg: [0, 360], shaft_max_rpm: 181, motor_max_rpm: 600, status: "XY_DOCUMENTED; Z_AND_LOCAL_SHAPE_DESIGN_APPROXIMATION" }, { id: 8, source_xy_m: [46.4, -23.8], native_xy_m: [46.4, 23.8], source_ref_ids: ["DP2016"], source_region: "page 7 Fig.10 table; page 2 Fig.2 axes", azimuth_range_deg: [0, 360], shaft_max_rpm: 181, motor_max_rpm: 600, status: "XY_DOCUMENTED; Z_AND_LOCAL_SHAPE_DESIGN_APPROXIMATION" }], t2 = {
  equipment_slots: Q1,
  thruster_slots: e2
}, o2 = 30, n2 = 481, a2 = { 0: { radial_error_m: 7e-3, min_segments: 8, detail_level: 2, triangle_budget: 25e4 }, 1: { radial_error_m: 0.025, min_segments: 6, detail_level: 1, triangle_budget: 12e4 }, 2: { radial_error_m: 0.07, min_segments: 5, detail_level: 0, triangle_budget: 65e3 } }, s2 = { railing_height_m: 1.1, railing_post_pitch_m: 2.4, railing_radius_m: 0.042, crane_boom_chord_radius_m: 0.12, crane_boom_height_m: 2.6, crane_boom_bays: 13, coating_band_baseline_m: [17.5, 24.5] }, i2 = { crane_slew_amplitude_deg: 18, crane_luff_range_deg: [52, 70], crane_hoist_length_m: [7, 12], top_drive_travel_m: [4, 22], door_range_deg: [0, 92], thruster_spin_period_s: 4, thruster_azimuth_amplitude_deg: 24 }, r2 = {
  fps: o2,
  animation_frames: n2,
  lod: a2,
  detail: s2,
  motion: i2
}, c2 = { panel_thickness_m: 0.16, frame_gap_m: 0.14, name_width_fraction: 0.91, name_height_fraction: 0.5, name_z_fraction: 0.14, english_width_fraction: 0.9, english_height_fraction: 0.15, english_z_fraction: -0.28, logo_height_fraction: 0.8, glyph_surface_gap_m: 0.025, walkway_enclosure_m: 1.1 }, l2 = { surface_offset_m: 0.16, name_size_m: [26, 2.7], english_size_m: [22, 0.75] }, _2 = {
  derrick: c2,
  deck_box: l2
}, d2 = /* @__PURE__ */ JSON.parse('{"name":{"text":"海洋石油981","aspect":5.736954476441882,"parts":[{"color":"ink","vertices":[[2.8684772,-0.3093717],[2.7779552,-0.3093717],[2.7779552,0.3807241],[2.6512249,0.3807241],[2.7066029,0.470181],[2.8684772,0.470181],[2.3477101,0.1176784],[2.4078142,0.0784078],[2.4507454,0.0319489],[2.4765042,-0.0216986],[2.4850904,-0.0825346],[2.4804646,-0.1330538],[2.4665869,-0.17918],[2.4434573,-0.2209132],[2.4110756,-0.2582535],[2.3712059,-0.2890043],[2.3256122,-0.3109691],[2.2742943,-0.324148],[2.2172522,-0.328541],[2.16031,-0.324148],[2.1092917,-0.3109691],[2.0641972,-0.2890043],[2.0250265,-0.2582535],[1.9933439,-0.2213126],[1.9707134,-0.1807775],[1.9571351,-0.1366481],[1.9526091,-0.0889244],[1.961395,-0.0256923],[1.9877528,0.0298189],[2.0316825,0.0776091],[2.0931842,0.1176784],[2.0475238,0.1507588],[2.0149094,0.1892971],[1.9953408,0.2332934],[1.9888179,0.2827476],[1.9930777,0.3225173],[2.0058572,0.3598242],[2.0271564,0.3946685],[2.0569754,0.42705],[2.0927516,0.4543064],[2.1319222,0.4737753],[2.1744874,0.4854566],[2.2204471,0.4893503],[2.2663404,0.4855564],[2.3087061,0.4741747],[2.347544,0.455205],[2.3828541,0.4286475],[2.4122071,0.396632],[2.4331736,0.3612885],[2.4457534,0.3226171],[2.4499468,0.2806176],[2.443557,0.2324946],[2.4243875,0.1892971],[2.3924385,0.151025],[2.2220446,0.156017],[2.2483692,0.1584132],[2.2730298,0.1656017],[2.2960263,0.1775825],[2.3173588,0.1943556],[2.3352967,0.2142238],[2.3481097,0.2354898],[2.3557974,0.2581535],[2.3583598,0.2822151],[2.3559636,0.3060436],[2.3487751,0.3280085],[2.3367944,0.3481097],[2.3200212,0.3663471],[2.2994542,0.3814896],[2.2760915,0.3923056],[2.2499333,0.3987953],[2.2209796,0.4009585],[2.1919595,0.3987953],[2.1656017,0.3923056],[2.1419062,0.3814896],[2.1208732,0.3663471],[2.103634,0.3481097],[2.0913204,0.3280085],[2.0839321,0.3060436],[2.0814695,0.2822151],[2.0841319,0.2581535],[2.0921192,0.2354898],[2.1054313,0.2142238],[2.1240681,0.1943556],[2.1461661,0.1775825],[2.1698616,0.1656017],[2.1951544,0.1584132],[2.2188498,-0.2412141],[2.2554579,-0.238352],[2.2886048,-0.2297657],[2.3182906,-0.2154553],[2.3445155,-0.1954207],[2.3659479,-0.1713925],[2.3812567,-0.1451012],[2.3904421,-0.1165469],[2.3935037,-0.0857295],[2.3903422,-0.0548456],[2.3808574,-0.0260916],[2.3650493,0.0005325],[2.3429179,0.0250266],[2.3162938,0.0455271],[2.2870074,0.0601704],[2.2550585,0.0689563],[2.2204471,0.071885],[2.1857361,0.0688565],[2.1534877,0.059771],[2.123702,0.0446286],[2.0963791,0.0234292],[2.0735489,-0.0018637],[2.0572417,-0.0292865],[2.0474573,-0.0588392],[2.0441959,-0.0905218],[2.0472244,-0.1218384],[2.0563099,-0.1502929],[2.0714524,-0.1758853],[2.0926517,-0.1986156],[2.11871,-0.2172524],[2.1484291,-0.2305644],[2.181809,-0.2385517],[1.664004,0.0186368],[1.6485621,0.0153754],[1.6331202,0.0130458],[1.6176782,0.011648],[1.6022362,0.0111821],[1.5567424,0.0154087],[1.5150425,0.0280884],[1.4771365,0.0492212],[1.4430243,0.0788072],[1.414836,0.114783],[1.3947015,0.1550852],[1.3826208,0.1997138],[1.378594,0.2486688],[1.3830535,0.2977236],[1.3964321,0.3426517],[1.4187298,0.3834531],[1.4499466,0.4201278],[1.4876196,0.4504126],[1.5292863,0.4720447],[1.5749466,0.4850239],[1.6246005,0.4893503],[1.6740547,0.4849241],[1.7191159,0.4716453],[1.7597842,0.4495141],[1.7960595,0.4185303],[1.8258785,0.3813565],[1.8471777,0.340655],[1.8599572,0.2964257],[1.864217,0.2486688],[1.8628192,0.2214789],[1.8586259,0.1942226],[1.8516371,0.1668996],[1.8418528,0.1395101],[1.829406,0.1115215],[1.81443,0.0824015],[1.7969247,0.0521499],[1.7768901,0.0207668],[1.5415334,-0.3317359],[1.464856,-0.2827476],[1.6214056,0.0931842],[1.6521563,0.096013],[1.680511,0.1044994],[1.7064694,0.1186435],[1.7300318,0.1384451],[1.7496005,0.1621738],[1.7635781,0.188099],[1.7719647,0.2162206],[1.7747601,0.2465389],[1.7719646,0.276857],[1.763578,0.3049787],[1.7496004,0.3309038],[1.7300318,0.3546326],[1.7064694,0.3744342],[1.680511,0.3885782],[1.6521563,0.3970647],[1.6214056,0.3998935],[1.5906548,0.397098],[1.5623001,0.3887114],[1.5363417,0.3747337],[1.5127794,0.355165],[1.4932106,0.3316027],[1.479233,0.3056442],[1.4708465,0.2772896],[1.4680509,0.2465389],[1.4708465,0.2157881],[1.479233,0.1874334],[1.4932106,0.161475],[1.5127794,0.1379127],[1.5363416,0.118344],[1.5623,0.1043663],[1.5906547,0.0959797],[0.5670924,-0.128328],[0.5616013,-0.1436036],[0.5557773,-0.1606763],[0.5496204,-0.1795461],[0.5431308,-0.200213],[0.5362418,-0.2228767],[0.5288869,-0.247737],[0.5210661,-0.2747937],[0.5127794,-0.3040469],[0.5065227,-0.3272431],[0.5005323,-0.3499734],[0.4948081,-0.3722378],[0.4893502,-0.3940362],[0.4840254,-0.4160344],[0.4787005,-0.4388978],[0.4733757,-0.4626265],[0.4680509,-0.4872205],[0.4544727,-0.4779686],[0.4414269,-0.4693823],[0.4289136,-0.4614617],[0.4169327,-0.4542066],[0.4051516,-0.4475506],[0.3932373,-0.4414271],[0.3811899,-0.435836],[0.3690094,-0.4307774],[0.3779617,-0.4118411],[0.3867144,-0.3923057],[0.3952674,-0.3721712],[0.4036207,-0.3514377],[0.4119074,-0.3296393],[0.4202607,-0.3063099],[0.4286806,-0.2814497],[0.437167,-0.2550586],[0.4434902,-0.2332601],[0.4496803,-0.2115282],[0.4557373,-0.1898629],[0.4616611,-0.1682641],[0.4673188,-0.1463991],[0.472577,-0.1239351],[0.4774359,-0.100872],[0.4818955,-0.0772098],[0.4910808,-0.0867945],[0.5005323,-0.0953142],[0.5102501,-0.1027689],[0.5202341,-0.1091587],[0.5307506,-0.1147497],[0.5420658,-0.1198083],[0.5541798,-0.1243344],[0.5191691,0.0101171],[0.50193,0.0253927],[0.4832267,0.0403355],[0.4630589,0.0549454],[0.4414269,0.0692226],[0.4190627,0.0826345],[0.3966984,0.0946486],[0.3743342,0.1052649],[0.35197,0.1144835],[0.3998933,0.1890309],[0.423023,0.1781816],[0.4455536,0.1669329],[0.4674852,0.1552849],[0.4888177,0.1432375],[0.5099505,0.1306576],[0.5312831,0.1174121],[0.5528153,0.103501],[0.5745472,0.0889244],[0.5617676,0.2454739],[0.5416332,0.2655751],[0.5216984,0.284345],[0.5019633,0.3017838],[0.4824279,0.3178914],[0.462826,0.3328674],[0.4428912,0.3469115],[0.4226236,0.3600239],[0.4020232,0.3722045],[0.4595312,0.4371672],[0.4818289,0.424554],[0.5039934,0.4112087],[0.5260248,0.3971312],[0.5479231,0.3823216],[0.5693555,0.367046],[0.5899891,0.3515708],[0.6098241,0.3358959],[0.6288603,0.3200212],[1.1570818,-0.0740149],[0.9824279,-0.0740149],[0.9824279,-0.2902024],[1.1570818,-0.2902024],[0.7215121,-0.4755059],[0.6288603,-0.4755059],[0.6312897,-0.4520434],[0.6332533,-0.4295793],[0.6347509,-0.4081137],[0.6357826,-0.3876464],[0.6364814,-0.3671792],[0.6369806,-0.3457135],[0.6372801,-0.3232495],[0.63738,-0.299787],[0.63738,0.1411075],[0.6372801,0.1575146],[0.6369806,0.174787],[0.6364814,0.1929247],[0.6357826,0.2119275],[0.634884,0.2306643],[0.6337857,0.2480032],[0.6324878,0.2639443],[0.6309902,0.2784877],[0.646299,0.2769568],[0.6666664,0.2755591],[0.6920924,0.2742945],[0.722577,0.2731629],[0.7583198,0.2721645],[0.7995206,0.2712992],[0.8461792,0.2705671],[0.8982959,0.269968],[0.8976635,0.3122337],[0.8968316,0.349574],[0.8957998,0.3819888],[0.8945685,0.4094781],[0.893204,0.4327076],[0.891773,0.4523429],[0.8902753,0.4683839],[0.8887112,0.4808306],[0.9013577,0.4797989],[0.9148028,0.4788338],[0.9290466,0.4779352],[0.9440893,0.4771033],[0.9589987,0.4764044],[0.9728433,0.4759051],[0.9856228,0.4756056],[0.9973374,0.4755058],[1.0016305,0.4751397],[1.0049253,0.4740415],[1.0072216,0.4722111],[1.0085195,0.4696486],[1.0086193,0.466487],[1.0073214,0.4628594],[1.0046257,0.458766],[1.0005323,0.4542066],[0.9960728,0.449148],[0.9922788,0.443557],[0.9891505,0.4374334],[0.9866878,0.4307774],[0.9848241,0.4231895],[0.9834929,0.4142704],[0.9826941,0.4040201],[0.9824279,0.3924387],[0.9824279,0.269968],[1.0091851,0.2700013],[1.0340786,0.2701011],[1.0571085,0.2702675],[1.0782745,0.2705005],[1.0979098,0.2708],[1.116347,0.2711661],[1.1335861,0.2715987],[1.149627,0.272098],[1.1645698,0.2726637],[1.1785141,0.273296],[1.1914601,0.2739949],[1.2034077,0.2747604],[1.2147563,0.2755924],[1.2259052,0.2764909],[1.2368544,0.2774561],[1.2476036,0.2784877],[1.2466385,0.2711993],[1.2458731,0.2642438],[1.2453074,0.2576211],[1.2449412,0.2513312],[1.2446416,0.2450079],[1.2442756,0.2382854],[1.243843,0.2311634],[1.2433437,0.2236421],[1.2428778,0.2156882],[1.242545,0.2072683],[1.2423453,0.1983826],[1.2422788,0.1890309],[1.2422789,0.1788472],[1.2422789,0.1674654],[1.2422789,0.1548855],[1.2422788,0.1411075],[1.2422788,-0.2699681],[1.2423787,-0.2930644],[1.2426782,-0.3154952],[1.2431775,-0.3372604],[1.2438762,-0.35836],[1.2448414,-0.379393],[1.2461395,-0.4009585],[1.2477702,-0.4230564],[1.2497336,-0.4456869],[1.1570818,-0.4456869],[1.1570818,-0.3658147],[0.7215121,-0.3658147],[0.7215121,-0.2902024],[0.8982959,-0.2902024],[0.8982959,-0.0740149],[0.7215121,-0.0740149],[0.7215121,0.1964856],[0.7215121,-0.0015975],[0.8982959,-0.0015975],[0.8982959,0.1964856],[1.1570818,0.1964856],[0.9824279,0.1964856],[0.9824279,-0.0015975],[1.1570818,-0.0015975],[-0.0207669,-0.0015975],[-0.3945689,-0.0015975],[-0.3945689,-0.2827476],[-0.0207669,-0.2827476],[-0.4808308,-0.07082],[-0.4990684,-0.0914204],[-0.518637,-0.1127529],[-0.5395369,-0.1348176],[-0.561768,-0.1576145],[-0.5852638,-0.1808107],[-0.6099576,-0.2040735],[-0.6358495,-0.2274028],[-0.6629395,-0.2507987],[-0.6693292,-0.2396499],[-0.676784,-0.2285676],[-0.6853036,-0.2175519],[-0.6948883,-0.2066028],[-0.705072,-0.1961196],[-0.7153888,-0.1865016],[-0.7258388,-0.1777489],[-0.7364219,-0.1698616],[-0.705904,-0.148762],[-0.6761184,-0.1269968],[-0.6470649,-0.104566],[-0.6187435,-0.0814697],[-0.5912874,-0.0573749],[-0.5648298,-0.0319489],[-0.5393705,-0.0051917],[-0.5149097,0.0228967],[-0.4915138,0.0525492],[-0.4692494,0.0839989],[-0.4481165,0.1172458],[-0.4281152,0.1522897],[-0.4093785,0.18953],[-0.3920396,0.2293663],[-0.3760984,0.2717984],[-0.361555,0.3168264],[-0.4117414,0.3162273],[-0.4589991,0.3154952],[-0.5033282,0.3146299],[-0.5447286,0.3136315],[-0.5836663,0.3123669],[-0.6206072,0.3107028],[-0.6555513,0.3086395],[-0.6884986,0.3061767],[-0.6884986,0.4041533],[-0.6463327,0.4016905],[-0.6007723,0.3996272],[-0.5518173,0.3979632],[-0.4994677,0.3966986],[-0.4427917,0.3957667],[-0.3808575,0.3951011],[-0.313665,0.3947017],[-0.2412142,0.3945687],[-0.1677984,0.3947017],[-0.0998404,0.3951011],[-0.0373404,0.3957667],[0.0197016,0.3966986],[0.0722176,0.3979632],[0.1211393,0.3996272],[0.1664668,0.4016905],[0.2082,0.4041533],[0.2082,0.3061767],[0.1646031,0.3086727],[0.1168794,0.3108359],[0.065029,0.3126664],[0.009052,0.314164],[-0.0516509,0.3153288],[-0.1176786,0.3161608],[-0.189031,0.31666],[-0.2657084,0.3168264],[-0.275992,0.2868077],[-0.2876733,0.2563897],[-0.3007524,0.2255723],[-0.3152292,0.1943556],[-0.3305047,0.1634717],[-0.34598,0.1336528],[-0.3616549,0.1048988],[-0.3775295,0.0772098],[-0.0708202,0.0772098],[-0.0460931,0.0773429],[-0.02303,0.0777423],[-0.0016309,0.0784079],[0.0181042,0.0793397],[0.0362418,0.0804712],[0.0528486,0.0817358],[0.0679245,0.0831336],[0.0814694,0.0846645],[0.0795059,0.0735489],[0.0778752,0.0615016],[0.0765773,0.0485223],[0.0756122,0.0346113],[0.0749133,0.0201012],[0.0744141,0.0053248],[0.0741145,-0.0097178],[0.0740147,-0.0250266],[0.0740147,-0.3019169],[0.0741145,-0.3180245],[0.0744141,-0.3354633],[0.0749133,-0.3542332],[0.0756122,-0.3743344],[0.0765773,-0.3949015],[0.0778752,-0.4150692],[0.0795059,-0.4348376],[0.0814694,-0.4542066],[-0.0207669,-0.4542066],[-0.0207669,-0.3626198],[-0.3945689,-0.3626198],[-0.3945689,-0.472311],[-0.4893506,-0.472311],[-0.4873538,-0.4507788],[-0.4856232,-0.4287806],[-0.4841589,-0.4063166],[-0.4829608,-0.3833866],[-0.4820289,-0.3601238],[-0.4813633,-0.3366614],[-0.480964,-0.3129992],[-0.4808308,-0.2891374],[-1.590522,-0.128328],[-1.5964459,-0.1435037],[-1.6025029,-0.1602769],[-1.608693,-0.1786475],[-1.6150162,-0.1986156],[-1.6217387,-0.2205139],[-1.6291268,-0.2446752],[-1.6371806,-0.2710996],[-1.6459001,-0.299787],[-1.6485958,-0.3095714],[-1.651358,-0.3197551],[-1.6541868,-0.3303381],[-1.6570821,-0.3413206],[-1.6600107,-0.3526025],[-1.6629393,-0.3640841],[-1.6658679,-0.3757654],[-1.6687968,-0.3876464],[-1.6716256,-0.3996273],[-1.6742548,-0.4116081],[-1.6766841,-0.4235889],[-1.6789138,-0.4355698],[-1.6809773,-0.4473842],[-1.6829075,-0.4588658],[-1.6847046,-0.4700146],[-1.6863686,-0.4808307],[-1.7006458,-0.4715455],[-1.7147233,-0.4628594],[-1.7286011,-0.4547724],[-1.7422791,-0.4472844],[-1.7558908,-0.4403954],[-1.769569,-0.4341054],[-1.7833137,-0.4284145],[-1.7971247,-0.4233227],[-1.7922991,-0.4135716],[-1.787407,-0.4034878],[-1.7824482,-0.3930711],[-1.777423,-0.3823216],[-1.7723977,-0.3713392],[-1.7674389,-0.3602236],[-1.7625468,-0.348975],[-1.7577212,-0.3375932],[-1.7529953,-0.3262447],[-1.7484026,-0.3150959],[-1.7439431,-0.3041467],[-1.7396167,-0.2933972],[-1.7355565,-0.2829473],[-1.7318958,-0.2728967],[-1.7286344,-0.2632455],[-1.7257723,-0.2539936],[-1.7206471,-0.2384518],[-1.7159213,-0.2237753],[-1.7115949,-0.209964],[-1.707668,-0.1970181],[-1.7040737,-0.184771],[-1.7007457,-0.1730565],[-1.6976839,-0.1618744],[-1.6948883,-0.1512247],[-1.6922924,-0.1409412],[-1.6898297,-0.1308573],[-1.6875001,-0.1209731],[-1.6853036,-0.1112886],[-1.6832402,-0.1015043],[-1.6813099,-0.0913206],[-1.6795128,-0.0807375],[-1.6778489,-0.0697551],[-1.6698617,-0.0791068],[-1.6608095,-0.0879925],[-1.6506923,-0.0964124],[-1.6395103,-0.1043664],[-1.6276625,-0.1116547],[-1.6155485,-0.1180778],[-1.6031684,-0.1236355],[-1.6341855,-0.0015975],[-1.641973,0.0048589],[-1.6504261,0.0114483],[-1.6595449,0.0181709],[-1.6693293,0.0250266],[-1.6795795,0.0319489],[-1.690096,0.0388711],[-1.7008787,0.0457934],[-1.7119277,0.0527156],[-1.7230766,0.0595048],[-1.7341589,0.0660277],[-1.7451746,0.0722843],[-1.7561237,0.0782747],[-1.7668067,0.0837992],[-1.7770236,0.0886581],[-1.7867747,0.0928514],[-1.7960598,0.0963791],[-1.7470715,0.1762513],[-1.7377531,0.1718251],[-1.7279022,0.167066],[-1.7175188,0.1619742],[-1.706603,0.1565495],[-1.6954208,0.1509584],[-1.6842387,0.1453674],[-1.6730565,0.1397763],[-1.6618745,0.1341853],[-1.650759,0.1285942],[-1.6397766,0.1230032],[-1.6289273,0.1174121],[-1.6182111,0.1118211],[-1.6077611,0.1063299],[-1.5977105,0.1010383],[-1.5880593,0.0959465],[-1.5788074,0.0910543],[-1.6033015,0.2614484],[-1.6094917,0.2685037],[-1.6163474,0.2758253],[-1.6238687,0.2834132],[-1.6320555,0.2912672],[-1.6407749,0.299321],[-1.6498937,0.3075079],[-1.6594117,0.315828],[-1.6693293,0.3242811],[-1.679513,0.332701],[-1.6898298,0.3409211],[-1.7002797,0.3489417],[-1.7108627,0.3567625],[-1.7213793,0.3643171],[-1.7316295,0.3715389],[-1.7416135,0.3784279],[-1.7513314,0.384984],[-1.6853036,0.4605963],[-1.6671993,0.4458533],[-1.649095,0.431443],[-1.6309907,0.4173655],[-1.6128862,0.4036208],[-1.5945156,0.3900093],[-1.5756125,0.3763312],[-1.5561769,0.3625865],[-1.536209,0.3487752],[-1.3434506,0.3072417],[-1.3498071,0.325812],[-1.357162,0.3442492],[-1.3655153,0.3625532],[-1.374867,0.3807241],[-1.3846181,0.3981629],[-1.3941694,0.4142704],[-1.4035211,0.4290468],[-1.4126732,0.442492],[-1.3200214,0.4797657],[-1.3124004,0.4654885],[-1.3044465,0.450346],[-1.2961598,0.4343383],[-1.2875402,0.4174653],[-1.2787875,0.3999268],[-1.2701014,0.3819223],[-1.2614819,0.3634518],[-1.2529289,0.3445154],[-1.2561238,0.2167199],[-1.2953276,0.2161208],[-1.3330672,0.2153887],[-1.3693425,0.2145234],[-1.4041535,0.213525],[-1.436768,0.2123269],[-1.4664538,0.2108626],[-1.493211,0.209132],[-1.5170395,0.2071352],[-1.5170395,0.3040469],[-1.4871208,0.3015841],[-1.4527424,0.2995207],[-1.4139045,0.2978567],[-1.3706071,0.2965921],[-1.3243146,0.2956603],[-1.276491,0.2949946],[-1.2271367,0.2945953],[-1.1762514,0.2944622],[-1.1626399,0.3192226],[-1.1505592,0.3434505],[-1.1400094,0.3671459],[-1.1309906,0.3903088],[-1.1231697,0.4136049],[-1.1162142,0.4376997],[-1.1101239,0.4625932],[-1.104899,0.4882854],[-1.0909214,0.4821951],[-1.0766775,0.4767039],[-1.0621674,0.4718117],[-1.047391,0.4675186],[-1.0328143,0.4638911],[-1.0189032,0.4609957],[-1.0056577,0.4588325],[-0.9930779,0.4574015],[-0.9869544,0.4566028],[-0.9824283,0.4552716],[-0.9794996,0.4534079],[-0.9781684,0.4510117],[-0.9785013,0.4482162],[-0.9805646,0.4451544],[-0.9843585,0.4418264],[-0.989883,0.4382321],[-0.995707,0.4337393],[-1.0035944,0.4255857],[-1.0135452,0.4137713],[-1.0255593,0.398296],[-1.0397698,0.3788272],[-1.0563101,0.355032],[-1.0751799,0.3269103],[-1.0963794,0.2944622],[-1.0621009,0.2950612],[-1.0306179,0.2957934],[-1.0019304,0.2966587],[-0.9760385,0.2976571],[-0.951744,0.2988552],[-0.927849,0.3003195],[-0.9043532,0.3020501],[-0.8812568,0.3040469],[-0.8812568,0.2071352],[-0.8951346,0.2082002],[-0.909079,0.2092651],[-0.9230899,0.2103301],[-0.9371674,0.2113951],[-0.951611,0.2123935],[-0.9667201,0.2132588],[-0.9824949,0.2139909],[-0.9989352,0.21459],[-1.016141,0.2150892],[-1.0342121,0.2155218],[-1.0531484,0.2158879],[-1.0729501,0.2161874],[-1.09385,0.2164204],[-1.1160812,0.2165868],[-1.1396435,0.2166866],[-1.1645369,0.2167199],[-1.1645369,0.0580404],[-1.1235691,0.0572417],[-1.0858627,0.0569755],[-1.0514178,0.0572417],[-1.0202345,0.0580404],[-0.9913141,0.0593051],[-0.9636583,0.0609691],[-0.9372672,0.0630325],[-0.9121408,0.0654952],[-0.9121408,-0.0314164],[-0.9372672,-0.0289537],[-0.9636583,-0.0268903],[-0.9913141,-0.0252263],[-1.0202345,-0.0239617],[-1.051418,-0.0229633],[-1.0858629,-0.022098],[-1.1235692,-0.0213658],[-1.1645369,-0.0207668],[-1.1645369,-0.1826411],[-1.1153158,-0.1820421],[-1.0698885,-0.1813099],[-1.028255,-0.1804446],[-0.9904155,-0.1794462],[-0.9553716,-0.1781816],[-0.9221248,-0.1765176],[-0.8906751,-0.1744542],[-0.8610226,-0.1719915],[-0.8610226,-0.2699681],[-0.8906751,-0.2675053],[-0.9221248,-0.265442],[-0.9553716,-0.263778],[-0.9904155,-0.2625133],[-1.028255,-0.2615815],[-1.0698884,-0.2609159],[-1.1153156,-0.2605165],[-1.1645369,-0.2603834],[-1.1644704,-0.2734625],[-1.1642708,-0.2871406],[-1.1639379,-0.3014177],[-1.163472,-0.3162939],[-1.1629062,-0.3315029],[-1.1622738,-0.3467785],[-1.1615749,-0.3621206],[-1.1608095,-0.3775293],[-1.1600109,-0.3929047],[-1.1592122,-0.408147],[-1.1584136,-0.4232561],[-1.1576146,-0.4382322],[-1.1567826,-0.4528088],[-1.155884,-0.4667199],[-1.154919,-0.4799654],[-1.1538874,-0.4925453],[-1.2667734,-0.4925453],[-1.2657417,-0.4799654],[-1.2647765,-0.4667199],[-1.263878,-0.4528088],[-1.2630459,-0.4382322],[-1.2622473,-0.4232561],[-1.2614486,-0.408147],[-1.2606499,-0.3929047],[-1.259851,-0.3775293],[-1.2590856,-0.3621206],[-1.2583867,-0.3467785],[-1.2577545,-0.3315029],[-1.2571887,-0.3162939],[-1.2567228,-0.3014177],[-1.2563899,-0.2871406],[-1.2561903,-0.2734625],[-1.2561238,-0.2603834],[-1.3422526,-0.2617812],[-1.4185305,-0.2638445],[-1.4849576,-0.2665735],[-1.5415338,-0.2699681],[-1.5415338,-0.1719915],[-1.5138115,-0.1740216],[-1.4838926,-0.175852],[-1.4517773,-0.1774827],[-1.4174656,-0.1789138],[-1.3808242,-0.1801451],[-1.3417201,-0.1811768],[-1.3001532,-0.1820088],[-1.2561238,-0.1826411],[-1.2561238,-0.0207668],[-1.2923324,-0.0213991],[-1.3264112,-0.0222311],[-1.3583601,-0.0232628],[-1.3881791,-0.0244942],[-1.4160678,-0.0259252],[-1.4422259,-0.0275559],[-1.4666535,-0.0293863],[-1.4893505,-0.0314164],[-1.4893505,0.0654952],[-1.4662209,0.0630657],[-1.4415604,0.0611022],[-1.415369,0.0596046],[-1.3876466,0.0585729],[-1.3580606,0.0579406],[-1.3262781,0.0576411],[-1.2922991,0.0576744],[-1.2561238,0.0580404],[-2.3104368,-0.2539936],[-2.3107031,-0.2483027],[-2.3115018,-0.2418797],[-2.312833,-0.2347244],[-2.3146967,-0.2268371],[-2.3169265,-0.218517],[-2.3193559,-0.2100639],[-2.321985,-0.2014777],[-2.3248137,-0.1927583],[-2.3278088,-0.1841055],[-2.3309372,-0.1757189],[-2.3341986,-0.1675985],[-2.3375933,-0.1597444],[-2.3409546,-0.1523895],[-2.3441162,-0.1457668],[-2.3470781,-0.1398762],[-2.3498403,-0.1347178],[-2.2699683,-0.1144835],[-2.2672392,-0.1211063],[-2.2643771,-0.1281949],[-2.261382,-0.1357495],[-2.2582536,-0.14377],[-2.2550921,-0.1520235],[-2.2519971,-0.1602769],[-2.2489686,-0.1685304],[-2.2460066,-0.1767838],[-2.2431112,-0.1849707],[-2.2402822,-0.1930245],[-2.23752,-0.2009452],[-2.2348243,-0.2087327],[-2.2322951,-0.2161542],[-2.2300321,-0.2229766],[-2.2280355,-0.2291999],[-2.2263049,-0.2348243],[-2.2902024,-0.0015975],[-2.2913673,0.003927],[-2.2927319,0.0098508],[-2.2942961,0.0161741],[-2.2960599,0.0228967],[-2.2980234,0.0298189],[-2.3001864,0.0367412],[-2.3025493,0.0436634],[-2.305112,0.0505857],[-2.3078076,0.0574414],[-2.3105698,0.064164],[-2.3133988,0.0707534],[-2.3162942,0.0772098],[-2.3191895,0.0833333],[-2.3220181,0.0889244],[-2.3247803,0.0939829],[-2.3274763,0.098509],[-2.247604,0.1187433],[-2.2407814,0.1066959],[-2.2341587,0.0939829],[-2.2277358,0.0806043],[-2.2215124,0.0665601],[-2.2157548,0.0524494],[-2.2107297,0.0388711],[-2.2064367,0.0258253],[-2.2028756,0.013312],[-2.6544198,-0.1208733],[-2.660277,-0.1355498],[-2.6661342,-0.1508254],[-2.6719913,-0.1667],[-2.6778488,-0.1831736],[-2.6841721,-0.2015109],[-2.6914271,-0.2229766],[-2.699614,-0.2475706],[-2.7087329,-0.2752929],[-2.7179514,-0.3014843],[-2.7264377,-0.3268104],[-2.7341919,-0.3512713],[-2.7412143,-0.3748669],[-2.7477705,-0.3981962],[-2.7541269,-0.4218584],[-2.7602838,-0.4458533],[-2.7662409,-0.4701811],[-2.7786211,-0.4592319],[-2.7912675,-0.4487487],[-2.8041801,-0.4387314],[-2.8173591,-0.42918],[-2.830538,-0.4202942],[-2.8434506,-0.4122737],[-2.856097,-0.4051185],[-2.8684772,-0.3988285],[-2.8632854,-0.390442],[-2.8583599,-0.3823216],[-2.8537007,-0.3744675],[-2.8493078,-0.3668797],[-2.8450479,-0.359192],[-2.8407881,-0.3510383],[-2.8365282,-0.3424188],[-2.8322686,-0.3333333],[-2.8279422,-0.3236156],[-2.8234825,-0.3130991],[-2.8188899,-0.3017838],[-2.8141641,-0.2896699],[-2.8091056,-0.2763911],[-2.8035145,-0.2615815],[-2.797391,-0.245241],[-2.7907349,-0.2273696],[-2.7851106,-0.2119609],[-2.7799522,-0.1976837],[-2.7752596,-0.1845381],[-2.7710331,-0.172524],[-2.7671394,-0.1613419],[-2.7634453,-0.1506922],[-2.759951,-0.1405751],[-2.7566562,-0.1309904],[-2.7535612,-0.1217386],[-2.7506659,-0.1126198],[-2.7479703,-0.1036342],[-2.7454741,-0.0947817],[-2.7430448,-0.0857628],[-2.7405486,-0.076278],[-2.737986,-0.0663272],[-2.7353568,-0.0559105],[-2.7284013,-0.0662939],[-2.7203142,-0.0761449],[-2.7110957,-0.0854633],[-2.7007457,-0.0942492],[-2.6896634,-0.102303],[-2.6782484,-0.1094249],[-2.6665006,-0.115615],[-2.6970182,0.0260916],[-2.7043066,0.0325812],[-2.7123271,0.0392705],[-2.7210798,0.0461595],[-2.7305646,0.0532481],[-2.7406151,0.0604033],[-2.751065,0.067492],[-2.7619142,0.0745141],[-2.773163,0.0814696],[-2.7846114,0.088292],[-2.7960597,0.0949147],[-2.807508,0.1013378],[-2.8189564,0.1075612],[-2.8302383,0.1134518],[-2.8411874,0.1188765],[-2.8518037,0.1238352],[-2.8620874,0.128328],[-2.8109692,0.2039404],[-2.8021167,0.1984824],[-2.7925988,0.1927583],[-2.7824152,0.1867679],[-2.7715657,0.1805112],[-2.7603503,0.1740549],[-2.7490684,0.1674654],[-2.7377199,0.1607428],[-2.7263047,0.1538871],[-2.7149229,0.1470314],[-2.7036743,0.1403088],[-2.6925588,0.1337194],[-2.6815763,0.127263],[-2.6708933,0.1210064],[-2.6606763,0.1150159],[-2.6509252,0.1092918],[-2.6416402,0.1038339],[-2.6522898,0.2774227],[-2.6585466,0.2846113],[-2.6656021,0.2923323],[-2.6734562,0.3005857],[-2.6821087,0.3093716],[-2.691394,0.3183905],[-2.7011451,0.3273429],[-2.711362,0.3362286],[-2.7220448,0.3450479],[-2.7329939,0.3537673],[-2.7440096,0.3623535],[-2.755092,0.3708067],[-2.7662409,0.3791267],[-2.7772899,0.3870806],[-2.7880726,0.3944355],[-2.798589,0.4011914],[-2.8088393,0.4073482],[-2.7428116,0.471246],[-2.7233761,0.4555711],[-2.703408,0.4394302],[-2.6829076,0.4228234],[-2.6618746,0.4057508],[-2.6411078,0.3887447],[-2.621406,0.3723376],[-2.6027692,0.3565295],[-2.5851971,0.3413205],[-2.449947,-0.0899894],[-2.4712461,-0.2731629],[-2.1272631,-0.2731629],[-2.1134187,-0.0899894],[-2.1080938,-0.0250266],[-2.0953144,0.1506922],[-2.4222579,0.1506922],[-2.4424923,-0.0250266],[-2.5010652,0.2060703],[-2.5084866,0.1964856],[-2.5158415,0.1869009],[-2.5231298,0.1773163],[-2.5303517,0.1677316],[-2.5375736,0.1582135],[-2.5448619,0.1488285],[-2.5522168,0.1395767],[-2.5596379,0.1304579],[-2.567492,0.136648],[-2.5761448,0.1424388],[-2.5855965,0.1478302],[-2.5958468,0.1528221],[-2.6064965,0.1571486],[-2.6171462,0.1605431],[-2.6277959,0.1630058],[-2.6384453,0.1645367],[-2.6243678,0.1792132],[-2.6098244,0.1955538],[-2.594815,0.2135583],[-2.57934,0.2332268],[-2.5637982,0.2540269],[-2.5485892,0.275426],[-2.533713,0.2974241],[-2.5191694,0.3200212],[-2.5050919,0.3429845],[-2.4916135,0.3660809],[-2.478734,0.3893104],[-2.4664539,0.412673],[-2.4551055,0.4357029],[-2.4450215,0.457934],[-2.4362024,0.4793663],[-2.4286477,0.5],[-2.4240219,0.4978035],[-2.4186639,0.4954739],[-2.4125738,0.4930111],[-2.405751,0.4904153],[-2.3984626,0.4877529],[-2.3909747,0.4850905],[-2.3832871,0.4824281],[-2.3753996,0.4797657],[-2.3674789,0.4771698],[-2.3596913,0.4747071],[-2.3520368,0.4723775],[-2.3445155,0.470181],[-2.3373938,0.4682508],[-2.3309375,0.4667199],[-2.3251468,0.4655883],[-2.3200215,0.4648562],[-2.3153289,0.4634584],[-2.3119011,0.4613951],[-2.3097378,0.4586661],[-2.3088392,0.4552716],[-2.3095382,0.451877],[-2.3121674,0.449148],[-2.3167267,0.4470846],[-2.3232164,0.4456868],[-2.3258787,0.4450545],[-2.328541,0.4442225],[-2.3312033,0.4431909],[-2.3338658,0.4419595],[-2.3365949,0.4403621],[-2.339457,0.4382321],[-2.3424523,0.4355697],[-2.3455807,0.4323748],[-2.3489418,0.4285476],[-2.3526359,0.4239882],[-2.3566629,0.4186967],[-2.3610224,0.412673],[-2.3658482,0.4058173],[-2.371273,0.3980298],[-2.3772966,0.3893104],[-2.3839193,0.3796592],[-2.0921195,0.3796592],[-2.0661278,0.3798589],[-2.0424657,0.380458],[-2.0211331,0.3814564],[-2.0021301,0.3828541],[-1.984658,0.3845847],[-1.9679181,0.3865815],[-1.9519105,0.3888445],[-1.936635,0.3913738],[-1.936635,0.3040469],[-1.9512781,0.3050785],[-1.9675188,0.3060436],[-1.9853569,0.3069422],[-2.0047925,0.3077742],[-2.0254261,0.3084731],[-2.0468585,0.3089723],[-2.0690895,0.3092718],[-2.0921195,0.3093716],[-2.4297126,0.3093716],[-2.4372673,0.2980564],[-2.4450215,0.2864749],[-2.4529755,0.2746272],[-2.4611291,0.2625133],[-2.4694159,0.2503328],[-2.4777692,0.2382854],[-2.4861891,0.2263711],[-2.4946754,0.21459],[-2.2422791,0.21459],[-2.2085664,0.2147231],[-2.1755857,0.2151225],[-2.1433373,0.2157881],[-2.1118212,0.2167199],[-2.0820357,0.217918],[-2.054979,0.2193823],[-2.0306513,0.2211128],[-2.0090524,0.2231096],[-2.0271567,-0.0239617],[-1.9960066,-0.0235623],[-1.9675188,-0.0223642],[-1.9416934,-0.0203674],[-1.9185305,-0.0175719],[-1.9185305,-0.0974441],[-1.930112,-0.0959465],[-1.9424922,-0.0946486],[-1.9556711,-0.0935503],[-1.9696487,-0.0926518],[-1.9843586,-0.0918863],[-1.999734,-0.0911875],[-2.015775,-0.0905552],[-2.0324815,-0.0899894],[-2.0452611,-0.272098],[-2.0190364,-0.2712993],[-1.9957403,-0.2699681],[-1.9753729,-0.2681044],[-1.9579341,-0.2657082],[-1.9579341,-0.3530352],[-1.9663206,-0.3515043],[-1.975506,-0.3501065],[-1.9854901,-0.3488419],[-1.9962728,-0.3477103],[-2.0079873,-0.3467119],[-2.0207669,-0.3458467],[-2.0346115,-0.3451145],[-2.049521,-0.3445155],[-2.0507857,-0.363352],[-2.0524496,-0.3804579],[-2.0545129,-0.3958333],[-2.0569757,-0.4094782],[-2.060337,-0.4217252],[-2.0650961,-0.4329073],[-2.071253,-0.4430245],[-2.0788075,-0.4520767],[-2.088026,-0.460197],[-2.0991748,-0.4675186],[-2.1122538,-0.4740415],[-2.1272631,-0.4797657],[-2.1447019,-0.485024],[-2.1650694,-0.4901491],[-2.1883654,-0.4951411],[-2.2145902,-0.5],[-2.2163873,-0.4878195],[-2.2196488,-0.4757721],[-2.2243745,-0.4638578],[-2.2305647,-0.4520767],[-2.2377532,-0.4406283],[-2.245474,-0.4297125],[-2.2537275,-0.4193291],[-2.2625135,-0.4094782],[-2.2442426,-0.4097111],[-2.2277689,-0.4093451],[-2.2130923,-0.4083799],[-2.200213,-0.4068158],[-2.1888315,-0.4046858],[-2.1786479,-0.4020234],[-2.1696623,-0.3988285],[-2.1618745,-0.3951012],[-2.1552183,-0.390808],[-2.1496273,-0.3859159],[-2.1451013,-0.3804247],[-2.1416402,-0.3743344],[-2.138878,-0.3675453],[-2.1364485,-0.3599574],[-2.1343518,-0.3515708],[-2.132588,-0.3423855],[-2.3881792,-0.3423855],[-2.4030885,-0.3424188],[-2.416933,-0.3425186],[-2.4297126,-0.342685],[-2.4414273,-0.342918],[-2.4523764,-0.3431842],[-2.4628597,-0.3434505],[-2.4728768,-0.3437167],[-2.4824282,-0.343983],[-2.4917134,-0.3443158],[-2.5009322,-0.3447817],[-2.5100842,-0.3453807],[-2.5191694,-0.3461129],[-2.5284878,-0.3469449],[-2.5383388,-0.3478435],[-2.5487222,-0.3488086],[-2.5596379,-0.3498403],[-2.533014,-0.0910543],[-2.5462928,-0.0916201],[-2.5595052,-0.0922524],[-2.5726507,-0.0929513],[-2.5857298,-0.0937167],[-2.5983427,-0.0945487],[-2.6100905,-0.0954473],[-2.6209731,-0.0964124],[-2.6309905,-0.0974441],[-2.6309905,-0.0175719],[-2.6199081,-0.0186036],[-2.6079605,-0.0195687],[-2.5951478,-0.0204673],[-2.5814699,-0.0212993],[-2.5673924,-0.0221313],[-2.5533814,-0.0230298],[-2.5394369,-0.023995],[-2.5255592,-0.0250266]],"faces":[[2,0,5],[0,2,1],[4,3,2],[2,5,4],[23,22,113],[113,112,23],[24,23,112],[112,111,24],[25,24,111],[111,110,25],[26,25,110],[110,109,26],[27,26,109],[109,108,27],[28,27,108],[108,107,28],[29,28,107],[34,33,79],[79,78,34],[35,34,78],[78,77,35],[36,35,77],[77,76,36],[37,36,76],[30,106,105],[74,73,39],[73,40,39],[18,86,117],[102,85,103],[18,117,19],[116,19,117],[84,104,103],[103,85,84],[41,72,71],[19,116,20],[115,20,116],[30,105,104],[104,84,30],[84,83,30],[82,30,83],[40,73,72],[72,41,40],[20,115,21],[115,114,21],[22,21,114],[113,22,114],[29,107,106],[106,30,29],[30,82,31],[82,81,31],[32,31,81],[81,80,32],[33,32,80],[79,33,80],[37,76,75],[38,37,75],[75,74,38],[74,39,38],[42,70,69],[17,88,87],[100,56,101],[55,101,56],[68,43,69],[42,69,43],[98,6,99],[67,66,45],[44,67,45],[88,17,16],[16,89,88],[99,6,100],[56,100,6],[57,56,6],[6,58,57],[67,44,68],[43,68,44],[14,13,91],[92,91,13],[13,12,92],[93,92,12],[12,11,93],[94,93,11],[11,10,94],[95,94,10],[10,9,95],[96,95,9],[9,8,96],[97,96,8],[8,7,97],[51,50,61],[62,61,50],[50,49,62],[63,62,49],[49,48,63],[64,63,48],[48,47,64],[89,16,15],[90,89,15],[15,14,90],[14,91,90],[97,7,98],[6,98,7],[58,6,53],[59,58,53],[53,52,59],[60,59,52],[52,51,60],[51,61,60],[64,47,65],[47,46,65],[66,65,46],[45,66,46],[17,87,18],[86,18,87],[101,55,102],[55,54,102],[85,102,54],[70,42,71],[41,71,42],[128,127,183],[183,182,128],[129,128,182],[182,181,129],[130,129,181],[181,180,130],[131,130,180],[180,179,131],[132,131,179],[122,121,157],[122,157,188],[122,188,123],[187,123,188],[123,187,124],[186,124,187],[175,174,136],[174,137,136],[156,155,118],[124,186,125],[186,185,125],[126,125,185],[185,184,126],[127,126,184],[183,127,184],[132,179,178],[133,132,178],[178,177,133],[134,133,177],[177,176,134],[135,134,176],[176,175,135],[175,136,135],[118,159,158],[118,158,119],[138,173,172],[172,139,138],[170,140,171],[169,141,170],[140,170,141],[139,172,171],[171,140,139],[150,149,163],[164,163,149],[149,148,164],[148,147,164],[165,164,147],[147,146,165],[166,165,146],[146,145,166],[167,166,145],[145,144,167],[159,118,154],[160,159,154],[154,153,160],[161,160,153],[153,152,161],[162,161,152],[152,151,162],[151,150,162],[150,163,162],[167,144,168],[144,143,168],[143,142,168],[169,168,142],[141,169,142],[154,118,155],[157,121,120],[120,119,157],[119,158,157],[137,174,173],[173,138,137],[212,214,213],[214,212,211],[215,214,211],[245,244,246],[215,211,210],[244,243,247],[246,244,247],[229,228,230],[206,205,204],[206,204,207],[204,203,207],[208,207,203],[209,208,203],[203,202,209],[210,209,202],[215,210,202],[216,215,202],[202,201,216],[217,216,201],[201,200,217],[218,217,200],[200,199,218],[219,218,199],[240,250,241],[250,249,241],[242,241,249],[249,248,242],[243,242,248],[247,243,248],[262,261,265],[265,264,262],[263,262,264],[191,235,234],[256,255,271],[235,191,190],[236,235,190],[190,189,236],[238,237,254],[253,238,254],[271,270,256],[257,256,270],[270,269,257],[258,257,269],[268,258,269],[219,199,198],[220,219,198],[198,197,220],[221,220,197],[197,196,221],[222,221,196],[196,195,222],[223,222,195],[195,194,223],[224,223,194],[194,193,224],[225,224,193],[193,192,225],[226,225,192],[192,191,226],[191,234,226],[234,233,226],[227,226,233],[233,232,227],[228,227,232],[232,231,228],[230,228,231],[238,253,239],[253,252,239],[240,239,252],[252,251,240],[250,240,251],[258,268,259],[268,267,259],[260,259,267],[267,266,260],[261,260,266],[265,261,266],[301,300,385],[300,299,385],[385,299,298],[381,380,382],[386,384,383],[383,387,386],[301,385,388],[388,302,301],[390,336,303],[327,326,319],[328,327,318],[327,319,318],[332,331,315],[316,315,331],[331,330,316],[317,316,330],[330,329,317],[329,328,317],[328,318,317],[383,382,275],[275,274,383],[387,383,274],[274,391,387],[388,387,391],[391,390,388],[390,303,388],[302,388,303],[303,336,304],[336,335,304],[305,304,335],[306,305,335],[307,306,335],[335,334,307],[334,333,307],[308,307,333],[333,332,308],[332,315,308],[315,314,308],[309,308,314],[314,313,309],[310,309,313],[313,312,310],[311,310,312],[347,346,389],[346,345,389],[341,340,389],[342,341,389],[343,342,389],[344,343,389],[389,345,344],[377,376,378],[376,375,378],[379,378,375],[375,374,379],[374,373,379],[373,372,379],[276,379,372],[372,371,276],[371,370,276],[370,369,276],[273,276,369],[369,368,273],[392,273,368],[389,392,368],[368,367,389],[367,366,389],[366,365,389],[365,364,389],[364,363,389],[363,362,389],[362,361,389],[361,360,389],[347,389,360],[360,359,347],[348,347,359],[359,358,348],[349,348,358],[358,357,349],[357,356,349],[350,349,356],[356,355,350],[355,354,350],[351,350,354],[354,353,351],[353,352,351],[275,382,379],[379,276,275],[391,274,273],[273,392,391],[389,340,390],[340,339,390],[339,338,390],[338,337,390],[336,390,337],[319,326,325],[320,319,325],[325,324,320],[321,320,324],[324,323,321],[323,322,321],[279,278,277],[280,279,277],[281,280,277],[277,380,281],[282,281,380],[283,282,380],[284,283,380],[285,284,380],[380,381,285],[286,285,381],[381,384,286],[386,385,287],[288,287,385],[289,288,385],[290,289,385],[291,290,385],[292,291,385],[385,298,292],[298,297,292],[293,292,297],[297,296,293],[294,293,296],[295,294,296],[272,271,255],[384,386,287],[287,286,384],[382,380,379],[414,410,409],[410,414,411],[412,411,414],[413,412,414],[414,409,415],[436,438,437],[435,440,439],[433,441,434],[402,401,416],[417,416,401],[401,400,417],[400,418,417],[440,435,434],[434,441,440],[406,405,404],[407,406,404],[408,407,404],[404,403,408],[409,408,403],[415,409,403],[403,402,415],[402,416,415],[435,439,436],[438,436,439],[395,394,397],[443,431,430],[430,444,443],[503,502,501],[504,503,501],[505,504,501],[501,500,505],[506,505,500],[507,506,500],[508,507,500],[509,508,500],[500,395,509],[395,510,509],[510,395,397],[421,420,397],[397,394,421],[422,421,394],[394,423,422],[442,432,431],[431,443,442],[418,400,399],[419,418,399],[399,398,419],[398,397,419],[397,420,419],[432,442,433],[441,433,442],[462,446,463],[463,446,445],[466,465,428],[429,428,465],[465,464,429],[464,463,429],[463,445,429],[447,461,448],[448,461,460],[460,449,448],[475,393,476],[393,475,474],[473,472,393],[393,474,473],[449,460,459],[461,447,462],[446,462,447],[458,451,450],[453,456,455],[455,454,453],[452,457,456],[456,453,452],[484,483,477],[478,477,483],[483,482,478],[479,478,482],[482,481,479],[481,480,479],[451,458,457],[457,452,451],[497,496,498],[496,495,498],[495,494,498],[499,498,494],[494,493,499],[493,492,499],[492,491,499],[491,490,499],[396,499,490],[490,489,396],[489,488,396],[393,396,488],[488,487,393],[487,486,393],[486,485,393],[476,393,485],[485,484,476],[484,477,476],[458,450,459],[449,459,450],[395,500,499],[499,396,395],[393,472,394],[472,471,394],[423,394,471],[424,423,471],[471,470,424],[425,424,470],[470,469,425],[426,425,469],[469,468,426],[427,426,468],[468,467,427],[467,466,427],[466,428,427],[444,430,429],[429,445,444],[544,543,542],[545,544,542],[545,542,541],[546,545,541],[541,540,546],[547,546,540],[548,547,540],[596,595,603],[603,602,596],[597,596,602],[602,601,597],[601,600,597],[598,597,600],[599,598,600],[575,574,576],[576,574,573],[536,535,534],[534,533,536],[537,536,533],[533,532,537],[532,531,537],[537,531,538],[531,530,538],[539,538,530],[530,529,539],[540,539,529],[548,540,529],[529,528,548],[549,548,528],[528,527,549],[550,549,527],[591,607,592],[607,606,592],[593,592,606],[606,605,593],[594,593,605],[605,604,594],[595,594,604],[603,595,604],[632,631,634],[633,632,634],[582,512,511],[809,808,810],[670,669,668],[668,671,670],[811,807,812],[828,825,824],[824,829,828],[666,672,667],[830,823,822],[822,831,830],[812,807,806],[806,813,812],[829,824,823],[823,830,829],[665,673,666],[672,666,673],[810,808,807],[807,811,810],[825,828,826],[827,826,828],[671,668,667],[667,672,671],[581,580,513],[513,512,581],[512,582,581],[584,583,616],[616,615,584],[585,584,615],[615,614,585],[586,585,614],[613,586,614],[618,617,642],[619,618,642],[642,641,619],[620,619,641],[621,620,641],[641,640,621],[622,621,640],[623,622,640],[640,639,623],[624,623,639],[550,527,526],[551,550,526],[526,525,551],[552,551,525],[525,524,552],[553,552,524],[524,523,553],[554,553,523],[523,522,554],[555,554,522],[522,521,555],[556,555,521],[521,520,556],[557,556,520],[520,519,557],[558,557,519],[519,518,558],[559,558,518],[560,559,518],[518,517,560],[561,560,517],[562,561,517],[517,516,562],[563,562,516],[564,563,516],[516,515,564],[565,564,515],[566,565,515],[515,514,566],[567,566,514],[568,567,514],[514,513,568],[513,580,568],[569,568,580],[580,579,569],[570,569,579],[571,570,579],[579,578,571],[572,571,578],[578,577,572],[573,572,577],[576,573,577],[586,613,587],[613,612,587],[588,587,612],[612,611,588],[611,610,588],[589,588,610],[610,609,589],[590,589,609],[609,608,590],[591,590,608],[607,591,608],[624,639,625],[639,638,625],[626,625,638],[638,637,626],[627,626,637],[628,627,637],[637,636,628],[629,628,636],[630,629,636],[636,635,630],[631,630,635],[634,631,635],[805,815,814],[832,821,820],[820,833,832],[674,664,663],[663,675,674],[815,805,816],[833,820,819],[819,834,833],[675,663,662],[662,676,675],[659,658,644],[645,644,658],[658,657,645],[646,645,657],[657,656,646],[647,646,656],[656,655,647],[648,647,655],[654,648,655],[736,735,661],[677,661,735],[678,677,735],[803,802,772],[804,803,772],[772,771,804],[817,804,771],[771,754,817],[818,817,754],[754,753,818],[835,818,753],[753,736,835],[736,661,835],[777,776,798],[799,798,776],[800,799,776],[776,775,800],[801,800,775],[775,774,801],[802,801,774],[774,773,802],[772,802,773],[678,735,734],[789,788,787],[787,786,789],[790,789,786],[786,785,790],[791,790,785],[785,784,791],[792,791,784],[784,783,792],[783,782,792],[793,792,782],[782,781,793],[794,793,781],[781,780,794],[795,794,780],[796,795,780],[780,779,796],[779,778,796],[797,796,778],[778,777,797],[777,798,797],[816,805,804],[804,817,816],[834,819,818],[818,835,834],[676,662,661],[661,677,676],[659,644,660],[732,710,733],[755,770,769],[769,756,755],[710,732,731],[731,711,710],[689,688,684],[685,684,688],[688,687,685],[686,685,687],[729,712,730],[727,713,728],[705,704,692],[704,693,692],[749,740,750],[739,750,740],[712,729,728],[728,713,712],[691,690,706],[706,705,691],[705,692,691],[756,769,768],[768,757,756],[750,739,751],[738,751,739],[711,731,730],[730,712,711],[708,707,683],[684,683,707],[707,706,684],[689,684,706],[706,690,689],[702,701,694],[701,695,694],[697,699,698],[696,700,699],[699,697,696],[741,748,747],[747,742,741],[725,714,726],[695,701,700],[700,696,695],[716,723,722],[715,724,723],[723,716,715],[717,721,720],[761,764,763],[763,762,761],[719,718,720],[717,720,718],[764,761,765],[760,765,761],[743,746,745],[745,744,743],[721,717,722],[716,722,717],[765,760,766],[760,759,766],[767,766,759],[758,767,759],[742,747,746],[746,743,742],[724,715,725],[714,725,715],[757,768,767],[767,758,757],[740,749,748],[748,741,740],[713,727,726],[726,714,713],[693,704,703],[703,702,693],[702,694,693],[754,771,770],[770,755,754],[751,738,752],[738,737,752],[753,752,737],[736,753,737],[733,710,734],[678,734,710],[679,678,710],[680,679,710],[710,709,680],[681,680,709],[709,708,681],[682,681,708],[708,683,682],[805,814,806],[813,806,814],[831,822,821],[821,832,831],[664,674,665],[673,665,674],[648,654,649],[654,653,649],[650,649,653],[653,652,650],[651,650,652],[644,643,660],[921,920,919],[919,922,921],[922,919,918],[923,922,918],[918,924,923],[924,918,917],[925,924,917],[976,975,977],[971,981,972],[981,980,972],[973,972,980],[980,979,973],[974,973,979],[979,978,974],[975,974,978],[977,975,978],[945,944,957],[946,945,957],[957,956,946],[947,946,956],[956,955,947],[948,947,955],[949,948,955],[955,954,949],[950,949,954],[954,953,950],[951,950,953],[952,951,953],[964,988,965],[988,987,965],[966,965,987],[987,986,966],[967,966,986],[986,985,967],[1005,1004,1013],[913,912,911],[914,913,911],[911,910,914],[915,914,910],[916,915,910],[910,909,916],[917,916,909],[925,917,909],[926,925,909],[909,908,926],[927,926,908],[928,927,908],[908,907,928],[929,928,907],[930,929,907],[931,930,907],[907,906,931],[932,931,906],[933,932,906],[906,905,933],[934,933,905],[905,904,934],[935,934,904],[936,935,904],[904,903,936],[937,936,903],[903,902,937],[938,937,902],[939,938,902],[902,901,939],[940,939,901],[941,940,901],[967,985,968],[985,984,968],[969,968,984],[984,983,969],[970,969,983],[983,982,970],[971,970,982],[981,971,982],[1005,1013,1006],[1013,1012,1006],[1007,1006,1012],[1008,1007,1012],[1012,1011,1008],[1009,1008,1011],[1010,1009,1011],[1043,1045,1044],[958,898,897],[959,958,897],[897,896,959],[1232,1229,1228],[1227,1234,1233],[1227,1233,1228],[1232,1228,1233],[1041,1040,1046],[1235,1226,1225],[1225,1236,1235],[1234,1227,1226],[1226,1235,1234],[1039,1047,1040],[1046,1040,1047],[1231,1230,1229],[1229,1232,1231],[1045,1043,1042],[1042,1041,1045],[1041,1046,1045],[995,994,1019],[1019,1018,995],[996,995,1018],[997,996,1018],[1018,1017,997],[998,997,1017],[1237,1224,1223],[1222,1238,1223],[1237,1223,1238],[1238,1222,1239],[1021,1212,1211],[1212,1021,1213],[1214,1213,1021],[1061,1060,1059],[1021,1211,1210],[1210,1209,1021],[1209,1208,1021],[1055,1054,1119],[1214,1021,1215],[1216,1215,1021],[1217,1216,1021],[1218,1217,1021],[1219,1218,1021],[1220,1219,1021],[1021,1020,1222],[1239,1222,1020],[1020,1027,1239],[1050,1127,1126],[1126,1125,1050],[1051,1050,1125],[1125,1124,1051],[1124,1123,1051],[1052,1051,1123],[1123,1122,1052],[1122,1121,1052],[1053,1052,1121],[1121,1120,1053],[1120,1119,1053],[1119,1054,1053],[1220,1021,1221],[1236,1225,1224],[1224,1237,1236],[1239,1027,1026],[1037,1036,1035],[1038,1037,1035],[1035,1034,1038],[1039,1038,1034],[1034,1033,1039],[1047,1039,1033],[1033,1032,1047],[1032,1031,1047],[1048,1047,1031],[1031,1030,1048],[1030,1029,1048],[1049,1048,1029],[1029,1028,1049],[1028,1127,1049],[1127,1050,1049],[1021,1222,1221],[941,901,900],[942,941,900],[943,942,900],[900,899,943],[944,943,899],[957,944,899],[899,898,957],[898,958,957],[961,960,993],[993,992,961],[962,961,992],[992,991,962],[963,962,991],[991,990,963],[990,989,963],[964,963,989],[988,964,989],[998,1017,999],[1017,1016,999],[1000,999,1016],[1001,1000,1016],[1016,1015,1001],[1002,1001,1015],[1015,1014,1002],[1003,1002,1014],[1004,1003,1014],[1013,1004,1014],[1095,1094,1068],[1069,1068,1094],[1094,1093,1069],[1070,1069,1093],[1093,1092,1070],[1092,1071,1070],[1096,1095,1067],[1095,1068,1067],[1073,1089,1088],[1088,1087,1073],[1087,1074,1073],[1072,1090,1089],[1089,1073,1072],[1075,1085,1084],[1084,1076,1075],[1074,1087,1086],[1086,1085,1074],[1085,1075,1074],[1071,1092,1091],[1091,1090,1071],[1090,1072,1071],[1082,1078,1083],[1077,1083,1078],[1081,1080,1082],[1080,1079,1082],[1078,1082,1079],[1186,1189,1187],[1188,1187,1189],[839,838,866],[866,865,839],[840,839,865],[865,864,840],[841,840,864],[864,863,841],[880,879,889],[889,888,880],[881,880,888],[882,881,888],[888,887,882],[883,882,887],[841,863,842],[863,862,842],[862,861,842],[843,842,861],[861,860,843],[844,843,860],[860,859,844],[845,844,859],[859,858,845],[846,845,858],[858,857,846],[847,846,857],[857,856,847],[848,847,856],[856,855,848],[855,854,848],[849,848,854],[854,853,849],[850,849,853],[851,850,853],[852,851,853],[883,887,884],[885,884,887],[886,885,887],[1076,1084,1083],[1083,1077,1076],[1178,1194,1193],[1181,1180,1179],[1182,1181,1179],[1183,1182,1179],[1179,1178,1183],[1178,1193,1183],[1193,1192,1183],[1117,1102,1101],[1132,1025,1133],[1117,1101,1118],[1174,1173,1198],[1173,1172,1198],[1172,1171,1198],[1199,1198,1171],[1025,1132,1131],[1194,1178,1177],[1195,1194,1177],[1177,1176,1195],[1196,1195,1176],[1176,1175,1196],[1197,1196,1175],[1175,1174,1197],[1174,1198,1197],[1025,1131,1130],[1118,1101,1100],[1163,1151,1164],[1161,1152,1162],[1137,1150,1149],[1104,1115,1114],[1114,1105,1104],[1162,1152,1163],[1151,1163,1152],[1103,1116,1115],[1115,1104,1103],[1153,1160,1159],[1146,1139,1147],[1158,1154,1159],[1153,1159,1154],[1147,1139,1138],[1106,1113,1112],[1112,1107,1106],[1157,1156,1155],[1142,1141,1143],[1140,1144,1143],[1143,1141,1140],[1144,1140,1145],[1108,1111,1110],[1110,1109,1108],[1154,1158,1157],[1157,1155,1154],[1139,1146,1145],[1145,1140,1139],[1107,1112,1111],[1111,1108,1107],[1160,1153,1161],[1152,1161,1153],[1147,1138,1148],[1149,1148,1138],[1137,1149,1138],[1105,1114,1113],[1113,1106,1105],[1199,1171,1170],[1170,1169,1199],[1169,1168,1199],[1200,1199,1168],[1168,1167,1200],[1201,1200,1167],[1167,1166,1201],[1202,1201,1166],[1166,1165,1202],[1203,1202,1165],[1204,1203,1165],[1165,1164,1204],[1022,1204,1164],[1164,1151,1022],[1023,1022,1151],[1151,1150,1023],[1024,1023,1150],[1150,1137,1024],[1025,1024,1137],[1025,1137,1136],[1136,1135,1025],[1135,1134,1025],[1133,1025,1134],[1102,1117,1116],[1116,1103,1102],[1183,1192,1184],[1192,1191,1184],[1185,1184,1191],[1191,1190,1185],[1186,1185,1190],[1189,1186,1190],[837,836,869],[869,868,837],[838,837,868],[868,867,838],[866,838,867],[895,894,870],[871,870,894],[872,871,894],[894,893,872],[873,872,893],[874,873,893],[893,892,874],[875,874,892],[892,891,875],[876,875,891],[877,876,891],[891,890,877],[878,877,890],[879,878,890],[889,879,890],[1130,1129,1025],[1021,1208,1207],[1207,1206,1021],[1206,1205,1021],[1127,1028,1026],[1026,1128,1127],[1055,1119,1100],[1056,1055,1100],[1057,1056,1100],[1100,1099,1057],[1099,1098,1057],[1058,1057,1098],[1098,1097,1058],[1097,1096,1058],[1096,1067,1058],[1067,1066,1058],[1066,1065,1058],[1059,1058,1065],[1065,1064,1059],[1064,1063,1059],[1063,1062,1059],[1061,1059,1062],[1021,1205,1022],[1204,1022,1205],[1027,1020,1023],[1128,1026,1025],[1129,1128,1025],[1023,1024,1027],[1100,1119,1118],[1026,1028,1239]]}]},"hull_name":{"text":"海 洋 石 油 981","aspect":6.801917452859896,"parts":[{"color":"ink","vertices":[[3.4009587,-0.3093717],[3.3104367,-0.3093717],[3.3104367,0.3807241],[3.1837064,0.3807241],[3.2390844,0.470181],[3.4009587,0.470181],[2.8801916,0.1176784],[2.9402957,0.0784078],[2.9832269,0.0319489],[3.0089857,-0.0216986],[3.0175719,-0.0825346],[3.0129461,-0.1330538],[2.9990684,-0.17918],[2.9759388,-0.2209132],[2.9435571,-0.2582535],[2.9036874,-0.2890043],[2.8580936,-0.3109691],[2.8067756,-0.324148],[2.7497337,-0.328541],[2.6927915,-0.324148],[2.6417732,-0.3109691],[2.5966786,-0.2890043],[2.557508,-0.2582535],[2.5258253,-0.2213126],[2.5031949,-0.1807775],[2.4896166,-0.1366481],[2.4850904,-0.0889244],[2.4938765,-0.0256923],[2.5202344,0.0298189],[2.5641641,0.0776091],[2.6256657,0.1176784],[2.5800053,0.1507588],[2.5473909,0.1892971],[2.5278222,0.2332934],[2.5212993,0.2827476],[2.5255592,0.3225173],[2.5383388,0.3598242],[2.5596382,0.3946685],[2.589457,0.42705],[2.6252329,0.4543064],[2.6644036,0.4737753],[2.7069686,0.4854566],[2.7529286,0.4893503],[2.7988219,0.4855564],[2.8411874,0.4741747],[2.8800252,0.455205],[2.9153356,0.4286475],[2.9446885,0.396632],[2.9656551,0.3612885],[2.9782349,0.3226171],[2.9824283,0.2806176],[2.9760385,0.2324946],[2.956869,0.1892971],[2.92492,0.151025],[2.7545262,0.156017],[2.7808507,0.1584132],[2.8055111,0.1656017],[2.8285077,0.1775825],[2.8498402,0.1943556],[2.8677782,0.2142238],[2.8805909,0.2354898],[2.8882786,0.2581535],[2.8908413,0.2822151],[2.8884451,0.3060436],[2.8812566,0.3280085],[2.8692759,0.3481097],[2.8525027,0.3663471],[2.8319355,0.3814896],[2.808573,0.3923056],[2.7824149,0.3987953],[2.7534613,0.4009585],[2.7244408,0.3987953],[2.6980829,0.3923056],[2.6743876,0.3814896],[2.6533545,0.3663471],[2.6361155,0.3481097],[2.623802,0.3280085],[2.6164138,0.3060436],[2.613951,0.2822151],[2.6166133,0.2581535],[2.6246004,0.2354898],[2.6379124,0.2142238],[2.6565495,0.1943556],[2.6786475,0.1775825],[2.7023428,0.1656017],[2.7276357,0.1584132],[2.7513313,-0.2412141],[2.7879393,-0.238352],[2.8210863,-0.2297657],[2.8507721,-0.2154553],[2.8769967,-0.1954207],[2.8984291,-0.1713925],[2.913738,-0.1451012],[2.9229233,-0.1165469],[2.9259852,-0.0857295],[2.9228237,-0.0548456],[2.9133389,-0.0260916],[2.8975308,0.0005325],[2.8753994,0.0250266],[2.8487755,0.0455271],[2.819489,0.0601704],[2.78754,0.0689563],[2.7529286,0.071885],[2.7182174,0.0688565],[2.685969,0.059771],[2.6561832,0.0446286],[2.6288606,0.0234292],[2.6060304,-0.0018637],[2.5897231,-0.0292865],[2.5799388,-0.0588392],[2.5766774,-0.0905218],[2.5797059,-0.1218384],[2.5887914,-0.1502929],[2.6039338,-0.1758853],[2.6251333,-0.1986156],[2.6511915,-0.2172524],[2.6809107,-0.2305644],[2.7142906,-0.2385517],[2.1964855,0.0186368],[2.1810436,0.0153754],[2.1656017,0.0130458],[2.1501597,0.011648],[2.1347176,0.0111821],[2.0892239,0.0154087],[2.047524,0.0280884],[2.009618,0.0492212],[1.9755058,0.0788072],[1.9473175,0.114783],[1.927183,0.1550852],[1.9151023,0.1997138],[1.9110755,0.2486688],[1.915535,0.2977236],[1.9289136,0.3426517],[1.9512113,0.3834531],[1.982428,0.4201278],[2.0201011,0.4504126],[2.0617677,0.4720447],[2.1074281,0.4850239],[2.157082,0.4893503],[2.2065362,0.4849241],[2.2515974,0.4716453],[2.2922657,0.4495141],[2.328541,0.4185303],[2.3583598,0.3813565],[2.3796592,0.340655],[2.3924388,0.2964257],[2.3966986,0.2486688],[2.3953009,0.2214789],[2.3911075,0.1942226],[2.3841186,0.1668996],[2.3743343,0.1395101],[2.3618875,0.1115215],[2.3469115,0.0824015],[2.3294061,0.0521499],[2.3093716,0.0207668],[2.0740149,-0.3317359],[1.9973375,-0.2827476],[2.1538871,0.0931842],[2.1846378,0.096013],[2.2129925,0.1044994],[2.2389509,0.1186435],[2.2625132,0.1384451],[2.282082,0.1621738],[2.2960596,0.188099],[2.3044462,0.2162206],[2.3072416,0.2465389],[2.304446,0.276857],[2.2960595,0.3049787],[2.2820819,0.3309038],[2.2625132,0.3546326],[2.2389509,0.3744342],[2.2129925,0.3885782],[2.1846378,0.3970647],[2.1538871,0.3998935],[2.1231363,0.397098],[2.0947816,0.3887114],[2.0688232,0.3747337],[2.0452609,0.355165],[2.0256921,0.3316027],[2.0117145,0.3056442],[2.0033279,0.2772896],[2.0005324,0.2465389],[2.0033279,0.2157881],[2.0117145,0.1874334],[2.0256921,0.161475],[2.0452609,0.1379127],[2.0688231,0.118344],[2.0947815,0.1043663],[2.1231361,0.0959797],[0.8333328,-0.128328],[0.8278416,-0.1436036],[0.8220176,-0.1606763],[0.8158607,-0.1795461],[0.8093711,-0.200213],[0.8024821,-0.2228767],[0.7951273,-0.247737],[0.7873064,-0.2747937],[0.7790197,-0.3040469],[0.772763,-0.3272431],[0.7667726,-0.3499734],[0.7610484,-0.3722378],[0.7555905,-0.3940362],[0.7502657,-0.4160344],[0.7449409,-0.4388978],[0.7396161,-0.4626265],[0.7342913,-0.4872205],[0.720713,-0.4779686],[0.7076672,-0.4693823],[0.6951539,-0.4614617],[0.6831731,-0.4542066],[0.6713919,-0.4475506],[0.6594776,-0.4414271],[0.6474302,-0.435836],[0.6352497,-0.4307774],[0.6442021,-0.4118411],[0.6529547,-0.3923057],[0.6615077,-0.3721712],[0.669861,-0.3514377],[0.6781478,-0.3296393],[0.6865011,-0.3063099],[0.6949209,-0.2814497],[0.7034073,-0.2550586],[0.7097306,-0.2332601],[0.7159207,-0.2115282],[0.7219776,-0.1898629],[0.7279015,-0.1682641],[0.7335591,-0.1463991],[0.7388174,-0.1239351],[0.7436763,-0.100872],[0.7481358,-0.0772098],[0.7573211,-0.0867945],[0.7667727,-0.0953142],[0.7764905,-0.1027689],[0.7864744,-0.1091587],[0.796991,-0.1147497],[0.8083062,-0.1198083],[0.8204201,-0.1243344],[0.7854095,0.0101171],[0.7681704,0.0253927],[0.749467,0.0403355],[0.7292993,0.0549454],[0.7076672,0.0692226],[0.685303,0.0826345],[0.6629388,0.0946486],[0.6405746,0.1052649],[0.6182103,0.1144835],[0.6661337,0.1890309],[0.6892633,0.1781816],[0.7117939,0.1669329],[0.7337255,0.1552849],[0.755058,0.1432375],[0.7761909,0.1306576],[0.7975234,0.1174121],[0.8190557,0.103501],[0.8407875,0.0889244],[0.828008,0.2454739],[0.8078736,0.2655751],[0.7879388,0.284345],[0.7682037,0.3017838],[0.7486683,0.3178914],[0.7290663,0.3328674],[0.7091315,0.3469115],[0.6888639,0.3600239],[0.6682635,0.3722045],[0.7257715,0.4371672],[0.7480692,0.424554],[0.7702337,0.4112087],[0.7922652,0.3971312],[0.8141635,0.3823216],[0.8355958,0.367046],[0.8562295,0.3515708],[0.8760644,0.3358959],[0.8951006,0.3200212],[1.4233221,-0.0740149],[1.2486682,-0.0740149],[1.2486682,-0.2902024],[1.4233221,-0.2902024],[0.9877524,-0.4755059],[0.8951006,-0.4755059],[0.89753,-0.4520434],[0.8994936,-0.4295793],[0.9009912,-0.4081137],[0.9020229,-0.3876464],[0.9027218,-0.3671792],[0.903221,-0.3457135],[0.9035205,-0.3232495],[0.9036204,-0.299787],[0.9036204,0.1411075],[0.9035205,0.1575146],[0.903221,0.174787],[0.9027218,0.1929247],[0.9020229,0.2119275],[0.9011243,0.2306643],[0.9000261,0.2480032],[0.8987282,0.2639443],[0.8972306,0.2784877],[0.9125394,0.2769568],[0.9329068,0.2755591],[0.9583328,0.2742945],[0.9888174,0.2731629],[1.0245602,0.2721645],[1.0657609,0.2712992],[1.1124196,0.2705671],[1.1645362,0.269968],[1.1639039,0.3122337],[1.1630719,0.349574],[1.1620402,0.3819888],[1.1608088,0.4094781],[1.1594443,0.4327076],[1.1580133,0.4523429],[1.1565157,0.4683839],[1.1549516,0.4808306],[1.167598,0.4797989],[1.1810431,0.4788338],[1.195287,0.4779352],[1.2103296,0.4771033],[1.225239,0.4764044],[1.2390835,0.4759051],[1.2518631,0.4756056],[1.2635777,0.4755058],[1.2678709,0.4751397],[1.2711655,0.4740415],[1.2734619,0.4722111],[1.2747598,0.4696486],[1.2748597,0.466487],[1.2735618,0.4628594],[1.2708661,0.458766],[1.2667726,0.4542066],[1.2623131,0.449148],[1.2585192,0.443557],[1.2553908,0.4374334],[1.2529281,0.4307774],[1.2510644,0.4231895],[1.2497332,0.4142704],[1.2489345,0.4040201],[1.2486682,0.3924387],[1.2486682,0.269968],[1.2754254,0.2700013],[1.3003189,0.2701011],[1.3233487,0.2702675],[1.3445149,0.2705005],[1.3641501,0.2708],[1.3825873,0.2711661],[1.3998263,0.2715987],[1.4158673,0.272098],[1.4308101,0.2726637],[1.4447545,0.273296],[1.4577005,0.2739949],[1.4696481,0.2747604],[1.4809966,0.2755924],[1.4921454,0.2764909],[1.5030945,0.2774561],[1.513844,0.2784877],[1.5128789,0.2711993],[1.5121135,0.2642438],[1.5115477,0.2576211],[1.5111815,0.2513312],[1.510882,0.2450079],[1.5105159,0.2382854],[1.5100833,0.2311634],[1.5095841,0.2236421],[1.5091181,0.2156882],[1.5087853,0.2072683],[1.5085856,0.1983826],[1.5085191,0.1890309],[1.5085193,0.1788472],[1.5085193,0.1674654],[1.5085193,0.1548855],[1.5085191,0.1411075],[1.5085191,-0.2699681],[1.508619,-0.2930644],[1.5089186,-0.3154952],[1.5094178,-0.3372604],[1.5101166,-0.35836],[1.5110818,-0.379393],[1.5123798,-0.4009585],[1.5140105,-0.4230564],[1.5159739,-0.4456869],[1.4233221,-0.4456869],[1.4233221,-0.3658147],[0.9877524,-0.3658147],[0.9877524,-0.2902024],[1.1645362,-0.2902024],[1.1645362,-0.0740149],[0.9877524,-0.0740149],[0.9877524,0.1964856],[0.9877524,-0.0015975],[1.1645362,-0.0015975],[1.1645362,0.1964856],[1.4233221,0.1964856],[1.2486682,0.1964856],[1.2486682,-0.0015975],[1.4233221,-0.0015975],[-0.0207672,-0.0015975],[-0.3945691,-0.0015975],[-0.3945691,-0.2827476],[-0.0207672,-0.2827476],[-0.4808311,-0.07082],[-0.4990686,-0.0914204],[-0.5186373,-0.1127529],[-0.5395372,-0.1348176],[-0.5617683,-0.1576145],[-0.585264,-0.1808107],[-0.6099578,-0.2040735],[-0.6358497,-0.2274028],[-0.6629398,-0.2507987],[-0.6693295,-0.2396499],[-0.6767842,-0.2285676],[-0.6853039,-0.2175519],[-0.6948886,-0.2066028],[-0.7050723,-0.1961196],[-0.7153891,-0.1865016],[-0.7258391,-0.1777489],[-0.7364222,-0.1698616],[-0.7059043,-0.148762],[-0.6761187,-0.1269968],[-0.6470652,-0.104566],[-0.6187438,-0.0814697],[-0.5912877,-0.0573749],[-0.5648301,-0.0319489],[-0.5393708,-0.0051917],[-0.5149099,0.0228967],[-0.491514,0.0525492],[-0.4692497,0.0839989],[-0.4481168,0.1172458],[-0.4281155,0.1522897],[-0.4093788,0.18953],[-0.3920399,0.2293663],[-0.3760987,0.2717984],[-0.3615553,0.3168264],[-0.4117417,0.3162273],[-0.4589994,0.3154952],[-0.5033284,0.3146299],[-0.5447289,0.3136315],[-0.5836666,0.3123669],[-0.6206075,0.3107028],[-0.6555516,0.3086395],[-0.6884989,0.3061767],[-0.6884989,0.4041533],[-0.646333,0.4016905],[-0.6007726,0.3996272],[-0.5518176,0.3979632],[-0.499468,0.3966986],[-0.442792,0.3957667],[-0.3808577,0.3951011],[-0.3136652,0.3947017],[-0.2412145,0.3945687],[-0.1677986,0.3947017],[-0.0998407,0.3951011],[-0.0373407,0.3957667],[0.0197014,0.3966986],[0.0722173,0.3979632],[0.121139,0.3996272],[0.1664665,0.4016905],[0.2081997,0.4041533],[0.2081997,0.3061767],[0.1646028,0.3086727],[0.1168792,0.3108359],[0.0650288,0.3126664],[0.0090517,0.314164],[-0.0516512,0.3153288],[-0.1176788,0.3161608],[-0.1890313,0.31666],[-0.2657087,0.3168264],[-0.2759922,0.2868077],[-0.2876736,0.2563897],[-0.3007526,0.2255723],[-0.3152294,0.1943556],[-0.330505,0.1634717],[-0.3459802,0.1336528],[-0.3616552,0.1048988],[-0.3775297,0.0772098],[-0.0708205,0.0772098],[-0.0460934,0.0773429],[-0.0230303,0.0777423],[-0.0016312,0.0784079],[0.0181039,0.0793397],[0.0362415,0.0804712],[0.0528483,0.0817358],[0.0679242,0.0831336],[0.0814692,0.0846645],[0.0795056,0.0735489],[0.0778749,0.0615016],[0.076577,0.0485223],[0.0756119,0.0346113],[0.074913,0.0201012],[0.0744138,0.0053248],[0.0741143,-0.0097178],[0.0740145,-0.0250266],[0.0740145,-0.3019169],[0.0741143,-0.3180245],[0.0744138,-0.3354633],[0.074913,-0.3542332],[0.0756119,-0.3743344],[0.076577,-0.3949015],[0.0778749,-0.4150692],[0.0795056,-0.4348376],[0.0814692,-0.4542066],[-0.0207672,-0.4542066],[-0.0207672,-0.3626198],[-0.3945691,-0.3626198],[-0.3945691,-0.472311],[-0.4893508,-0.472311],[-0.487354,-0.4507788],[-0.4856234,-0.4287806],[-0.4841591,-0.4063166],[-0.482961,-0.3833866],[-0.4820292,-0.3601238],[-0.4813636,-0.3366614],[-0.4809642,-0.3129992],[-0.4808311,-0.2891374],[-1.8567629,-0.128328],[-1.8626868,-0.1435037],[-1.8687437,-0.1602769],[-1.8749339,-0.1786475],[-1.881257,-0.1986156],[-1.8879795,-0.2205139],[-1.8953677,-0.2446752],[-1.9034214,-0.2710996],[-1.912141,-0.299787],[-1.9148367,-0.3095714],[-1.9175988,-0.3197551],[-1.9204277,-0.3303381],[-1.923323,-0.3413206],[-1.9262516,-0.3526025],[-1.9291802,-0.3640841],[-1.9321088,-0.3757654],[-1.9350376,-0.3876464],[-1.9378665,-0.3996273],[-1.9404956,-0.4116081],[-1.942925,-0.4235889],[-1.9451547,-0.4355698],[-1.9472181,-0.4473842],[-1.9491484,-0.4588658],[-1.9509455,-0.4700146],[-1.9526095,-0.4808307],[-1.9668867,-0.4715455],[-1.9809642,-0.4628594],[-1.994842,-0.4547724],[-2.00852,-0.4472844],[-2.0221317,-0.4403954],[-2.0358099,-0.4341054],[-2.0495545,-0.4284145],[-2.0633656,-0.4233227],[-2.05854,-0.4135716],[-2.0536479,-0.4034878],[-2.0486891,-0.3930711],[-2.0436638,-0.3823216],[-2.0386386,-0.3713392],[-2.0336798,-0.3602236],[-2.0287877,-0.348975],[-2.0239621,-0.3375932],[-2.0192362,-0.3262447],[-2.0146435,-0.3150959],[-2.010184,-0.3041467],[-2.0058576,-0.2933972],[-2.0017974,-0.2829473],[-1.9981367,-0.2728967],[-1.9948752,-0.2632455],[-1.9920132,-0.2539936],[-1.986888,-0.2384518],[-1.9821621,-0.2237753],[-1.9778358,-0.209964],[-1.9739088,-0.1970181],[-1.9703146,-0.184771],[-1.9669865,-0.1730565],[-1.9639248,-0.1618744],[-1.9611292,-0.1512247],[-1.9585333,-0.1409412],[-1.9560706,-0.1308573],[-1.953741,-0.1209731],[-1.9515445,-0.1112886],[-1.9494811,-0.1015043],[-1.9475508,-0.0913206],[-1.9457537,-0.0807375],[-1.9440897,-0.0697551],[-1.9361026,-0.0791068],[-1.9270504,-0.0879925],[-1.9169332,-0.0964124],[-1.9057512,-0.1043664],[-1.8939034,-0.1116547],[-1.8817894,-0.1180778],[-1.8694092,-0.1236355],[-1.9004263,-0.0015975],[-1.9082139,0.0048589],[-1.916667,0.0114483],[-1.9257858,0.0181709],[-1.9355701,0.0250266],[-1.9458203,0.0319489],[-1.9563369,0.0388711],[-1.9671196,0.0457934],[-1.9781686,0.0527156],[-1.9893175,0.0595048],[-2.0003997,0.0660277],[-2.0114155,0.0722843],[-2.0223646,0.0782747],[-2.0330475,0.0837992],[-2.0432645,0.0886581],[-2.0530156,0.0928514],[-2.0623006,0.0963791],[-2.0133124,0.1762513],[-2.003994,0.1718251],[-1.9941431,0.167066],[-1.9837597,0.1619742],[-1.9728439,0.1565495],[-1.9616617,0.1509584],[-1.9504795,0.1453674],[-1.9392974,0.1397763],[-1.9281154,0.1341853],[-1.9169998,0.1285942],[-1.9060175,0.1230032],[-1.8951681,0.1174121],[-1.8844519,0.1118211],[-1.8740019,0.1063299],[-1.8639514,0.1010383],[-1.8543002,0.0959465],[-1.8450483,0.0910543],[-1.8695424,0.2614484],[-1.8757325,0.2685037],[-1.8825883,0.2758253],[-1.8901096,0.2834132],[-1.8982964,0.2912672],[-1.9070158,0.299321],[-1.9161345,0.3075079],[-1.9256526,0.315828],[-1.9355701,0.3242811],[-1.9457538,0.332701],[-1.9560707,0.3409211],[-1.9665206,0.3489417],[-1.9771036,0.3567625],[-1.9876201,0.3643171],[-1.9978703,0.3715389],[-2.0078544,0.3784279],[-2.0175723,0.384984],[-1.9515445,0.4605963],[-1.9334402,0.4458533],[-1.9153359,0.431443],[-1.8972316,0.4173655],[-1.8791271,0.4036208],[-1.8607565,0.3900093],[-1.8418534,0.3763312],[-1.8224178,0.3625865],[-1.8024498,0.3487752],[-1.6096915,0.3072417],[-1.616048,0.325812],[-1.6234029,0.3442492],[-1.6317562,0.3625532],[-1.6411079,0.3807241],[-1.650859,0.3981629],[-1.6604103,0.4142704],[-1.669762,0.4290468],[-1.6789141,0.442492],[-1.5862623,0.4797657],[-1.5786413,0.4654885],[-1.5706874,0.450346],[-1.5624007,0.4343383],[-1.5537811,0.4174653],[-1.5450284,0.3999268],[-1.5363422,0.3819223],[-1.5277227,0.3634518],[-1.5191697,0.3445154],[-1.5223646,0.2167199],[-1.5615685,0.2161208],[-1.5993081,0.2153887],[-1.6355834,0.2145234],[-1.6703944,0.213525],[-1.7030089,0.2123269],[-1.7326947,0.2108626],[-1.7594519,0.209132],[-1.7832804,0.2071352],[-1.7832804,0.3040469],[-1.7533617,0.3015841],[-1.7189833,0.2995207],[-1.6801453,0.2978567],[-1.636848,0.2965921],[-1.5905554,0.2956603],[-1.5427319,0.2949946],[-1.4933776,0.2945953],[-1.4424923,0.2944622],[-1.4288808,0.3192226],[-1.4168001,0.3434505],[-1.4062503,0.3671459],[-1.3972315,0.3903088],[-1.3894106,0.4136049],[-1.3824551,0.4376997],[-1.3763648,0.4625932],[-1.3711399,0.4882854],[-1.3571623,0.4821951],[-1.3429184,0.4767039],[-1.3284083,0.4718117],[-1.3136319,0.4675186],[-1.2990552,0.4638911],[-1.2851441,0.4609957],[-1.2718986,0.4588325],[-1.2593188,0.4574015],[-1.2531953,0.4566028],[-1.2486693,0.4552716],[-1.2457407,0.4534079],[-1.2444094,0.4510117],[-1.2447422,0.4482162],[-1.2468056,0.4451544],[-1.2505995,0.4418264],[-1.2561239,0.4382321],[-1.2619478,0.4337393],[-1.2698352,0.4255857],[-1.279786,0.4137713],[-1.2918002,0.398296],[-1.3060107,0.3788272],[-1.322551,0.355032],[-1.3414208,0.3269103],[-1.3626203,0.2944622],[-1.3283418,0.2950612],[-1.2968587,0.2957934],[-1.2681712,0.2966587],[-1.2422794,0.2976571],[-1.2179849,0.2988552],[-1.1940897,0.3003195],[-1.1705941,0.3020501],[-1.1474977,0.3040469],[-1.1474977,0.2071352],[-1.1613754,0.2082002],[-1.1753198,0.2092651],[-1.1893306,0.2103301],[-1.2034083,0.2113951],[-1.2178518,0.2123935],[-1.2329609,0.2132588],[-1.2487356,0.2139909],[-1.2651761,0.21459],[-1.2823819,0.2150892],[-1.3004529,0.2155218],[-1.3193893,0.2158879],[-1.339191,0.2161874],[-1.3600909,0.2164204],[-1.382322,0.2165868],[-1.4058844,0.2166866],[-1.4307778,0.2167199],[-1.4307778,0.0580404],[-1.3898099,0.0572417],[-1.3521036,0.0569755],[-1.3176587,0.0572417],[-1.2864753,0.0580404],[-1.2575549,0.0593051],[-1.2298992,0.0609691],[-1.203508,0.0630325],[-1.1783816,0.0654952],[-1.1783816,-0.0314164],[-1.203508,-0.0289537],[-1.2298992,-0.0268903],[-1.2575549,-0.0252263],[-1.2864753,-0.0239617],[-1.3176588,-0.0229633],[-1.3521037,-0.022098],[-1.3898101,-0.0213658],[-1.4307778,-0.0207668],[-1.4307778,-0.1826411],[-1.3815566,-0.1820421],[-1.3361294,-0.1813099],[-1.294496,-0.1804446],[-1.2566564,-0.1794462],[-1.2216125,-0.1781816],[-1.1883657,-0.1765176],[-1.156916,-0.1744542],[-1.1272635,-0.1719915],[-1.1272635,-0.2699681],[-1.156916,-0.2675053],[-1.1883657,-0.265442],[-1.2216125,-0.263778],[-1.2566564,-0.2625133],[-1.2944959,-0.2615815],[-1.3361292,-0.2609159],[-1.3815565,-0.2605165],[-1.4307778,-0.2603834],[-1.4307113,-0.2734625],[-1.4305116,-0.2871406],[-1.4301788,-0.3014177],[-1.4297128,-0.3162939],[-1.4291471,-0.3315029],[-1.4285147,-0.3467785],[-1.4278158,-0.3621206],[-1.4270504,-0.3775293],[-1.4262518,-0.3929047],[-1.4254531,-0.408147],[-1.4246544,-0.4232561],[-1.4238555,-0.4382322],[-1.4230235,-0.4528088],[-1.4221249,-0.4667199],[-1.4211598,-0.4799654],[-1.4201283,-0.4925453],[-1.5330143,-0.4925453],[-1.5319826,-0.4799654],[-1.5310174,-0.4667199],[-1.5301188,-0.4528088],[-1.5292868,-0.4382322],[-1.5284881,-0.4232561],[-1.5276895,-0.408147],[-1.5268908,-0.3929047],[-1.5260919,-0.3775293],[-1.5253265,-0.3621206],[-1.5246276,-0.3467785],[-1.5239953,-0.3315029],[-1.5234296,-0.3162939],[-1.5229636,-0.3014177],[-1.5226308,-0.2871406],[-1.5224311,-0.2734625],[-1.5223646,-0.2603834],[-1.6084935,-0.2617812],[-1.6847714,-0.2638445],[-1.7511985,-0.2665735],[-1.8077747,-0.2699681],[-1.8077747,-0.1719915],[-1.7800524,-0.1740216],[-1.7501335,-0.175852],[-1.7180182,-0.1774827],[-1.6837065,-0.1789138],[-1.6470651,-0.1801451],[-1.607961,-0.1811768],[-1.5663941,-0.1820088],[-1.5223646,-0.1826411],[-1.5223646,-0.0207668],[-1.5585733,-0.0213991],[-1.5926521,-0.0222311],[-1.624601,-0.0232628],[-1.65442,-0.0244942],[-1.6823087,-0.0259252],[-1.7084668,-0.0275559],[-1.7328944,-0.0293863],[-1.7555914,-0.0314164],[-1.7555914,0.0654952],[-1.7324618,0.0630657],[-1.7078013,0.0611022],[-1.6816099,0.0596046],[-1.6538875,0.0585729],[-1.6243014,0.0579406],[-1.592519,0.0576411],[-1.55854,0.0576744],[-1.5223646,0.0580404],[-2.8429183,-0.2539936],[-2.8431846,-0.2483027],[-2.8439832,-0.2418797],[-2.8453145,-0.2347244],[-2.8471781,-0.2268371],[-2.849408,-0.218517],[-2.8518374,-0.2100639],[-2.8544665,-0.2014777],[-2.8572952,-0.1927583],[-2.8602903,-0.1841055],[-2.8634187,-0.1757189],[-2.8666801,-0.1675985],[-2.8700748,-0.1597444],[-2.8734361,-0.1523895],[-2.8765977,-0.1457668],[-2.8795596,-0.1398762],[-2.8823218,-0.1347178],[-2.8024498,-0.1144835],[-2.7997207,-0.1211063],[-2.7968586,-0.1281949],[-2.7938635,-0.1357495],[-2.7907351,-0.14377],[-2.7875736,-0.1520235],[-2.7844786,-0.1602769],[-2.7814501,-0.1685304],[-2.7784881,-0.1767838],[-2.7755927,-0.1849707],[-2.7727637,-0.1930245],[-2.7700015,-0.2009452],[-2.7673058,-0.2087327],[-2.7647766,-0.2161542],[-2.7625136,-0.2229766],[-2.7605167,-0.2291999],[-2.7587861,-0.2348243],[-2.8226839,-0.0015975],[-2.8238488,0.003927],[-2.8252134,0.0098508],[-2.8267776,0.0161741],[-2.8285413,0.0228967],[-2.8305049,0.0298189],[-2.8326679,0.0367412],[-2.8350308,0.0436634],[-2.8375934,0.0505857],[-2.8402891,0.0574414],[-2.8430513,0.064164],[-2.84588,0.0707534],[-2.8487755,0.0772098],[-2.8516709,0.0833333],[-2.8544999,0.0889244],[-2.8572621,0.0939829],[-2.8599578,0.098509],[-2.7800854,0.1187433],[-2.7732629,0.1066959],[-2.7666402,0.0939829],[-2.7602173,0.0806043],[-2.7539939,0.0665601],[-2.7482363,0.0524494],[-2.7432112,0.0388711],[-2.7389182,0.0258253],[-2.7353571,0.013312],[-3.1869013,-0.1208733],[-3.1927585,-0.1355498],[-3.1986156,-0.1508254],[-3.2044728,-0.1667],[-3.2103303,-0.1831736],[-3.2166536,-0.2015109],[-3.2239086,-0.2229766],[-3.2320955,-0.2475706],[-3.2412144,-0.2752929],[-3.2504329,-0.3014843],[-3.2589192,-0.3268104],[-3.2666734,-0.3512713],[-3.2736957,-0.3748669],[-3.280252,-0.3981962],[-3.2866084,-0.4218584],[-3.2927653,-0.4458533],[-3.2987224,-0.4701811],[-3.3111026,-0.4592319],[-3.323749,-0.4487487],[-3.3366616,-0.4387314],[-3.3498405,-0.42918],[-3.3630195,-0.4202942],[-3.3759321,-0.4122737],[-3.3885784,-0.4051185],[-3.4009587,-0.3988285],[-3.3957669,-0.390442],[-3.3908414,-0.3823216],[-3.3861822,-0.3744675],[-3.3817893,-0.3668797],[-3.3775294,-0.359192],[-3.3732696,-0.3510383],[-3.3690097,-0.3424188],[-3.3647501,-0.3333333],[-3.3604237,-0.3236156],[-3.355964,-0.3130991],[-3.3513713,-0.3017838],[-3.3466456,-0.2896699],[-3.3415871,-0.2763911],[-3.335996,-0.2615815],[-3.3298725,-0.245241],[-3.3232163,-0.2273696],[-3.3175921,-0.2119609],[-3.3124336,-0.1976837],[-3.3077411,-0.1845381],[-3.3035146,-0.172524],[-3.2996209,-0.1613419],[-3.2959268,-0.1506922],[-3.2924324,-0.1405751],[-3.2891376,-0.1309904],[-3.2860426,-0.1217386],[-3.2831474,-0.1126198],[-3.2804518,-0.1036342],[-3.2779556,-0.0947817],[-3.2755262,-0.0857628],[-3.2730301,-0.076278],[-3.2704675,-0.0663272],[-3.2678383,-0.0559105],[-3.2608827,-0.0662939],[-3.2527957,-0.0761449],[-3.2435769,-0.0854633],[-3.233227,-0.0942492],[-3.2221448,-0.102303],[-3.2107299,-0.1094249],[-3.1989821,-0.115615],[-3.2294997,0.0260916],[-3.2367881,0.0325812],[-3.2448086,0.0392705],[-3.2535613,0.0461595],[-3.2630461,0.0532481],[-3.2730966,0.0604033],[-3.2835465,0.067492],[-3.2943957,0.0745141],[-3.3056445,0.0814696],[-3.3170928,0.088292],[-3.3285412,0.0949147],[-3.3399895,0.1013378],[-3.3514379,0.1075612],[-3.3627198,0.1134518],[-3.3736689,0.1188765],[-3.3842852,0.1238352],[-3.3945689,0.128328],[-3.3434507,0.2039404],[-3.3345982,0.1984824],[-3.32508,0.1927583],[-3.3148964,0.1867679],[-3.3040472,0.1805112],[-3.2928318,0.1740549],[-3.2815498,0.1674654],[-3.2702014,0.1607428],[-3.2587862,0.1538871],[-3.2474044,0.1470314],[-3.2361558,0.1403088],[-3.2250403,0.1337194],[-3.2140578,0.127263],[-3.2033747,0.1210064],[-3.1931578,0.1150159],[-3.1834067,0.1092918],[-3.1741217,0.1038339],[-3.1847713,0.2774227],[-3.1910281,0.2846113],[-3.1980836,0.2923323],[-3.2059377,0.3005857],[-3.2145902,0.3093716],[-3.2238754,0.3183905],[-3.2336266,0.3273429],[-3.2438435,0.3362286],[-3.2545263,0.3450479],[-3.2654754,0.3537673],[-3.2764911,0.3623535],[-3.2875734,0.3708067],[-3.2987224,0.3791267],[-3.3097714,0.3870806],[-3.3205541,0.3944355],[-3.3310704,0.4011914],[-3.3413208,0.4073482],[-3.2752931,0.471246],[-3.2558576,0.4555711],[-3.2358895,0.4394302],[-3.2153891,0.4228234],[-3.194356,0.4057508],[-3.1735893,0.3887447],[-3.1538875,0.3723376],[-3.1352507,0.3565295],[-3.1176786,0.3413205],[-2.9824283,-0.0899894],[-3.0037276,-0.2731629],[-2.6597446,-0.2731629],[-2.6459,-0.0899894],[-2.6405755,-0.0250266],[-2.6277959,0.1506922],[-2.9547394,0.1506922],[-2.9749737,-0.0250266],[-3.0335467,0.2060703],[-3.0409681,0.1964856],[-3.048323,0.1869009],[-3.0556113,0.1773163],[-3.0628332,0.1677316],[-3.0700548,0.1582135],[-3.0773431,0.1488285],[-3.084698,0.1395767],[-3.0921197,0.1304579],[-3.0999738,0.136648],[-3.1086265,0.1424388],[-3.1180782,0.1478302],[-3.1283283,0.1528221],[-3.138978,0.1571486],[-3.1496277,0.1605431],[-3.1602773,0.1630058],[-3.1709268,0.1645367],[-3.1568493,0.1792132],[-3.1423059,0.1955538],[-3.1272967,0.2135583],[-3.1118214,0.2332268],[-3.0962796,0.2540269],[-3.0810707,0.275426],[-3.0661945,0.2974241],[-3.0516509,0.3200212],[-3.0375734,0.3429845],[-3.024095,0.3660809],[-3.0112155,0.3893104],[-2.9989354,0.412673],[-2.987587,0.4357029],[-2.977503,0.457934],[-2.9686838,0.4793663],[-2.9611292,0.5],[-2.9565034,0.4978035],[-2.9511454,0.4954739],[-2.9450553,0.4930111],[-2.9382325,0.4904153],[-2.9309441,0.4877529],[-2.9234562,0.4850905],[-2.9157685,0.4824281],[-2.907881,0.4797657],[-2.8999604,0.4771698],[-2.8921728,0.4747071],[-2.8845185,0.4723775],[-2.8769972,0.470181],[-2.8698753,0.4682508],[-2.863419,0.4667199],[-2.8576283,0.4655883],[-2.852503,0.4648562],[-2.8478104,0.4634584],[-2.8443826,0.4613951],[-2.8422195,0.4586661],[-2.841321,0.4552716],[-2.8420197,0.451877],[-2.8446489,0.449148],[-2.8492082,0.4470846],[-2.8556979,0.4456868],[-2.8583604,0.4450545],[-2.861023,0.4442225],[-2.8636856,0.4431909],[-2.8663476,0.4419595],[-2.8690766,0.4403621],[-2.8719387,0.4382321],[-2.8749338,0.4355697],[-2.8780619,0.4323748],[-2.8814233,0.4285476],[-2.8851174,0.4239882],[-2.8891443,0.4186967],[-2.8935041,0.412673],[-2.8983297,0.4058173],[-2.9037545,0.3980298],[-2.9097783,0.3893104],[-2.9164008,0.3796592],[-2.624601,0.3796592],[-2.5986093,0.3798589],[-2.5749471,0.380458],[-2.5536146,0.3814564],[-2.5346116,0.3828541],[-2.5171394,0.3845847],[-2.5003996,0.3865815],[-2.4843919,0.3888445],[-2.4691165,0.3913738],[-2.4691165,0.3040469],[-2.4837597,0.3050785],[-2.5000003,0.3060436],[-2.5178384,0.3069422],[-2.5372739,0.3077742],[-2.5579076,0.3084731],[-2.57934,0.3089723],[-2.601571,0.3092718],[-2.624601,0.3093716],[-2.9621941,0.3093716],[-2.9697488,0.2980564],[-2.977503,0.2864749],[-2.985457,0.2746272],[-2.9936106,0.2625133],[-3.0018974,0.2503328],[-3.0102507,0.2382854],[-3.0186706,0.2263711],[-3.0271569,0.21459],[-2.7747606,0.21459],[-2.7410478,0.2147231],[-2.7080672,0.2151225],[-2.6758188,0.2157881],[-2.6443027,0.2167199],[-2.614517,0.217918],[-2.5874604,0.2193823],[-2.5631325,0.2211128],[-2.5415337,0.2231096],[-2.5596382,-0.0239617],[-2.5284881,-0.0235623],[-2.5000003,-0.0223642],[-2.474175,-0.0203674],[-2.451012,-0.0175719],[-2.451012,-0.0974441],[-2.4625934,-0.0959465],[-2.4749736,-0.0946486],[-2.4881526,-0.0935503],[-2.5021302,-0.0926518],[-2.5168399,-0.0918863],[-2.5322153,-0.0911875],[-2.5482564,-0.0905552],[-2.564963,-0.0899894],[-2.5777426,-0.272098],[-2.5515178,-0.2712993],[-2.5282218,-0.2699681],[-2.5078544,-0.2681044],[-2.4904155,-0.2657082],[-2.4904155,-0.3530352],[-2.4988023,-0.3515043],[-2.5079876,-0.3501065],[-2.5179717,-0.3488419],[-2.5287541,-0.3477103],[-2.5404688,-0.3467119],[-2.5532484,-0.3458467],[-2.567093,-0.3451145],[-2.5820025,-0.3445155],[-2.5832673,-0.363352],[-2.5849314,-0.3804579],[-2.5869948,-0.3958333],[-2.589457,-0.4094782],[-2.5928183,-0.4217252],[-2.5975774,-0.4329073],[-2.6037343,-0.4430245],[-2.611289,-0.4520767],[-2.6205075,-0.460197],[-2.6316564,-0.4675186],[-2.6447354,-0.4740415],[-2.6597446,-0.4797657],[-2.6771834,-0.485024],[-2.6975508,-0.4901491],[-2.7208468,-0.4951411],[-2.7470717,-0.5],[-2.7488688,-0.4878195],[-2.7521302,-0.4757721],[-2.756856,-0.4638578],[-2.763046,-0.4520767],[-2.7702344,-0.4406283],[-2.7779555,-0.4297125],[-2.7862089,-0.4193291],[-2.794995,-0.4094782],[-2.7767241,-0.4097111],[-2.7602504,-0.4093451],[-2.745574,-0.4083799],[-2.7326948,-0.4068158],[-2.721313,-0.4046858],[-2.7111291,-0.4020234],[-2.7021435,-0.3988285],[-2.6943559,-0.3951012],[-2.6876998,-0.390808],[-2.6821087,-0.3859159],[-2.6775828,-0.3804247],[-2.6741218,-0.3743344],[-2.6713596,-0.3675453],[-2.66893,-0.3599574],[-2.6668332,-0.3515708],[-2.6650695,-0.3423855],[-2.9206607,-0.3423855],[-2.9355699,-0.3424188],[-2.9494145,-0.3425186],[-2.9621941,-0.342685],[-2.9739088,-0.342918],[-2.9848579,-0.3431842],[-2.9953412,-0.3434505],[-3.0053583,-0.3437167],[-3.0149096,-0.343983],[-3.0241949,-0.3443158],[-3.0334134,-0.3447817],[-3.0425654,-0.3453807],[-3.0516509,-0.3461129],[-3.0609693,-0.3469449],[-3.0708203,-0.3478435],[-3.0812037,-0.3488086],[-3.0921197,-0.3498403],[-3.0654955,-0.0910543],[-3.0787743,-0.0916201],[-3.0919867,-0.0922524],[-3.1051322,-0.0929513],[-3.1182112,-0.0937167],[-3.1308245,-0.0945487],[-3.1425722,-0.0954473],[-3.1534548,-0.0964124],[-3.163472,-0.0974441],[-3.163472,-0.0175719],[-3.1523898,-0.0186036],[-3.1404423,-0.0195687],[-3.1276295,-0.0204673],[-3.1139514,-0.0212993],[-3.0998739,-0.0221313],[-3.0858629,-0.0230298],[-3.0719184,-0.023995],[-3.0580407,-0.0250266]],"faces":[[2,0,5],[0,2,1],[4,3,2],[2,5,4],[23,22,113],[113,112,23],[24,23,112],[112,111,24],[25,24,111],[111,110,25],[26,25,110],[110,109,26],[27,26,109],[109,108,27],[28,27,108],[108,107,28],[29,28,107],[34,33,79],[79,78,34],[35,34,78],[78,77,35],[36,35,77],[77,76,36],[37,36,76],[30,106,105],[74,73,39],[73,40,39],[18,86,117],[102,85,103],[18,117,19],[116,19,117],[84,104,103],[103,85,84],[41,72,71],[19,116,20],[115,20,116],[30,105,104],[104,84,30],[84,83,30],[82,30,83],[40,73,72],[72,41,40],[20,115,21],[115,114,21],[22,21,114],[113,22,114],[29,107,106],[106,30,29],[30,82,31],[82,81,31],[32,31,81],[81,80,32],[33,32,80],[79,33,80],[37,76,75],[38,37,75],[75,74,38],[74,39,38],[42,70,69],[17,88,87],[100,56,101],[55,101,56],[68,43,69],[42,69,43],[98,6,99],[67,66,45],[44,67,45],[88,17,16],[16,89,88],[99,6,100],[56,100,6],[57,56,6],[6,58,57],[67,44,68],[43,68,44],[14,13,91],[92,91,13],[13,12,92],[93,92,12],[12,11,93],[94,93,11],[11,10,94],[95,94,10],[10,9,95],[96,95,9],[9,8,96],[97,96,8],[8,7,97],[51,50,61],[62,61,50],[50,49,62],[63,62,49],[49,48,63],[64,63,48],[48,47,64],[89,16,15],[90,89,15],[15,14,90],[14,91,90],[97,7,98],[6,98,7],[58,6,53],[59,58,53],[53,52,59],[60,59,52],[52,51,60],[51,61,60],[64,47,65],[47,46,65],[66,65,46],[45,66,46],[17,87,18],[86,18,87],[101,55,102],[55,54,102],[85,102,54],[70,42,71],[41,71,42],[128,127,183],[183,182,128],[129,128,182],[182,181,129],[130,129,181],[181,180,130],[131,130,180],[180,179,131],[132,131,179],[122,121,157],[122,157,188],[122,188,123],[187,123,188],[123,187,124],[186,124,187],[175,174,136],[174,137,136],[156,155,118],[124,186,125],[186,185,125],[126,125,185],[185,184,126],[127,126,184],[183,127,184],[132,179,178],[133,132,178],[178,177,133],[134,133,177],[177,176,134],[135,134,176],[176,175,135],[175,136,135],[118,159,158],[118,158,119],[138,173,172],[172,139,138],[170,140,171],[169,141,170],[140,170,141],[139,172,171],[171,140,139],[150,149,163],[164,163,149],[149,148,164],[148,147,164],[165,164,147],[147,146,165],[166,165,146],[146,145,166],[167,166,145],[145,144,167],[159,118,154],[160,159,154],[154,153,160],[161,160,153],[153,152,161],[162,161,152],[152,151,162],[151,150,162],[150,163,162],[167,144,168],[144,143,168],[143,142,168],[169,168,142],[141,169,142],[154,118,155],[157,121,120],[120,119,157],[119,158,157],[137,174,173],[173,138,137],[212,214,213],[214,212,211],[215,214,211],[245,244,246],[215,211,210],[244,243,247],[246,244,247],[229,228,230],[206,205,204],[206,204,207],[204,203,207],[208,207,203],[209,208,203],[203,202,209],[210,209,202],[215,210,202],[216,215,202],[202,201,216],[217,216,201],[201,200,217],[218,217,200],[200,199,218],[219,218,199],[240,250,241],[250,249,241],[242,241,249],[249,248,242],[243,242,248],[247,243,248],[262,261,265],[265,264,262],[263,262,264],[191,235,234],[256,255,271],[235,191,190],[236,235,190],[190,189,236],[238,237,254],[253,238,254],[271,270,256],[257,256,270],[270,269,257],[258,257,269],[268,258,269],[219,199,198],[220,219,198],[198,197,220],[221,220,197],[197,196,221],[222,221,196],[196,195,222],[223,222,195],[195,194,223],[224,223,194],[194,193,224],[225,224,193],[193,192,225],[226,225,192],[192,191,226],[191,234,226],[234,233,226],[227,226,233],[233,232,227],[228,227,232],[232,231,228],[230,228,231],[238,253,239],[253,252,239],[240,239,252],[252,251,240],[250,240,251],[258,268,259],[268,267,259],[260,259,267],[267,266,260],[261,260,266],[265,261,266],[301,300,385],[300,299,385],[385,299,298],[381,380,382],[386,384,383],[383,387,386],[301,385,388],[388,302,301],[390,336,303],[327,326,319],[328,327,318],[327,319,318],[332,331,315],[316,315,331],[331,330,316],[317,316,330],[330,329,317],[329,328,317],[328,318,317],[383,382,275],[275,274,383],[387,383,274],[274,391,387],[388,387,391],[391,390,388],[390,303,388],[302,388,303],[303,336,304],[336,335,304],[305,304,335],[306,305,335],[307,306,335],[335,334,307],[334,333,307],[308,307,333],[333,332,308],[332,315,308],[315,314,308],[309,308,314],[314,313,309],[310,309,313],[313,312,310],[311,310,312],[347,346,389],[346,345,389],[341,340,389],[342,341,389],[343,342,389],[344,343,389],[389,345,344],[377,376,378],[376,375,378],[379,378,375],[375,374,379],[374,373,379],[373,372,379],[276,379,372],[372,371,276],[371,370,276],[370,369,276],[273,276,369],[369,368,273],[392,273,368],[389,392,368],[368,367,389],[367,366,389],[366,365,389],[365,364,389],[364,363,389],[363,362,389],[362,361,389],[361,360,389],[347,389,360],[360,359,347],[348,347,359],[359,358,348],[349,348,358],[358,357,349],[357,356,349],[350,349,356],[356,355,350],[355,354,350],[351,350,354],[354,353,351],[353,352,351],[275,382,379],[379,276,275],[391,274,273],[273,392,391],[389,340,390],[340,339,390],[339,338,390],[338,337,390],[336,390,337],[319,326,325],[320,319,325],[325,324,320],[321,320,324],[324,323,321],[323,322,321],[279,278,277],[280,279,277],[281,280,277],[277,380,281],[282,281,380],[283,282,380],[284,283,380],[285,284,380],[380,381,285],[286,285,381],[381,384,286],[386,385,287],[288,287,385],[289,288,385],[290,289,385],[291,290,385],[292,291,385],[385,298,292],[298,297,292],[293,292,297],[297,296,293],[294,293,296],[295,294,296],[272,271,255],[384,386,287],[287,286,384],[382,380,379],[414,410,409],[410,414,411],[412,411,414],[413,412,414],[414,409,415],[436,438,437],[435,440,439],[433,441,434],[402,401,416],[417,416,401],[401,400,417],[400,418,417],[440,435,434],[434,441,440],[406,405,404],[407,406,404],[408,407,404],[404,403,408],[409,408,403],[415,409,403],[403,402,415],[402,416,415],[435,439,436],[438,436,439],[395,394,397],[443,431,430],[430,444,443],[503,502,501],[504,503,501],[505,504,501],[501,500,505],[506,505,500],[507,506,500],[508,507,500],[509,508,500],[500,395,509],[395,510,509],[510,395,397],[421,420,397],[397,394,421],[422,421,394],[394,423,422],[442,432,431],[431,443,442],[418,400,399],[419,418,399],[399,398,419],[398,397,419],[397,420,419],[432,442,433],[441,433,442],[462,446,463],[463,446,445],[466,465,428],[429,428,465],[465,464,429],[464,463,429],[463,445,429],[447,461,448],[448,461,460],[460,449,448],[475,393,476],[393,475,474],[473,472,393],[393,474,473],[449,460,459],[461,447,462],[446,462,447],[458,451,450],[453,456,455],[455,454,453],[452,457,456],[456,453,452],[484,483,477],[478,477,483],[483,482,478],[479,478,482],[482,481,479],[481,480,479],[451,458,457],[457,452,451],[497,496,498],[496,495,498],[495,494,498],[499,498,494],[494,493,499],[493,492,499],[492,491,499],[491,490,499],[396,499,490],[490,489,396],[489,488,396],[393,396,488],[488,487,393],[487,486,393],[486,485,393],[476,393,485],[485,484,476],[484,477,476],[458,450,459],[449,459,450],[395,500,499],[499,396,395],[393,472,394],[472,471,394],[423,394,471],[424,423,471],[471,470,424],[425,424,470],[470,469,425],[426,425,469],[469,468,426],[427,426,468],[468,467,427],[467,466,427],[466,428,427],[444,430,429],[429,445,444],[544,543,542],[545,544,542],[545,542,541],[546,545,541],[541,540,546],[547,546,540],[548,547,540],[596,595,603],[603,602,596],[597,596,602],[602,601,597],[601,600,597],[598,597,600],[599,598,600],[575,574,576],[576,574,573],[536,535,534],[534,533,536],[537,536,533],[533,532,537],[532,531,537],[537,531,538],[531,530,538],[539,538,530],[530,529,539],[540,539,529],[548,540,529],[529,528,548],[549,548,528],[528,527,549],[550,549,527],[591,607,592],[607,606,592],[593,592,606],[606,605,593],[594,593,605],[605,604,594],[595,594,604],[603,595,604],[632,631,634],[633,632,634],[582,512,511],[809,808,810],[670,669,668],[668,671,670],[811,807,812],[828,825,824],[824,829,828],[666,672,667],[830,823,822],[822,831,830],[812,807,806],[806,813,812],[829,824,823],[823,830,829],[665,673,666],[672,666,673],[810,808,807],[807,811,810],[825,828,826],[827,826,828],[671,668,667],[667,672,671],[581,580,513],[513,512,581],[512,582,581],[584,583,616],[616,615,584],[585,584,615],[615,614,585],[586,585,614],[613,586,614],[618,617,642],[619,618,642],[642,641,619],[620,619,641],[621,620,641],[641,640,621],[622,621,640],[623,622,640],[640,639,623],[624,623,639],[550,527,526],[551,550,526],[526,525,551],[552,551,525],[525,524,552],[553,552,524],[524,523,553],[554,553,523],[523,522,554],[555,554,522],[522,521,555],[556,555,521],[521,520,556],[557,556,520],[520,519,557],[558,557,519],[519,518,558],[559,558,518],[560,559,518],[518,517,560],[561,560,517],[562,561,517],[517,516,562],[563,562,516],[564,563,516],[516,515,564],[565,564,515],[566,565,515],[515,514,566],[567,566,514],[568,567,514],[514,513,568],[513,580,568],[569,568,580],[580,579,569],[570,569,579],[571,570,579],[579,578,571],[572,571,578],[578,577,572],[573,572,577],[576,573,577],[586,613,587],[613,612,587],[588,587,612],[612,611,588],[611,610,588],[589,588,610],[610,609,589],[590,589,609],[609,608,590],[591,590,608],[607,591,608],[624,639,625],[639,638,625],[626,625,638],[638,637,626],[627,626,637],[628,627,637],[637,636,628],[629,628,636],[630,629,636],[636,635,630],[631,630,635],[634,631,635],[805,815,814],[832,821,820],[820,833,832],[674,664,663],[663,675,674],[815,805,816],[833,820,819],[819,834,833],[675,663,662],[662,676,675],[659,658,644],[645,644,658],[658,657,645],[646,645,657],[657,656,646],[647,646,656],[656,655,647],[648,647,655],[654,648,655],[736,735,661],[677,661,735],[678,677,735],[803,802,772],[804,803,772],[772,771,804],[817,804,771],[771,754,817],[818,817,754],[754,753,818],[835,818,753],[753,736,835],[736,661,835],[777,776,798],[799,798,776],[800,799,776],[776,775,800],[801,800,775],[775,774,801],[802,801,774],[774,773,802],[772,802,773],[678,735,734],[789,788,787],[787,786,789],[790,789,786],[786,785,790],[791,790,785],[785,784,791],[792,791,784],[784,783,792],[783,782,792],[793,792,782],[782,781,793],[794,793,781],[781,780,794],[795,794,780],[796,795,780],[780,779,796],[779,778,796],[797,796,778],[778,777,797],[777,798,797],[816,805,804],[804,817,816],[834,819,818],[818,835,834],[676,662,661],[661,677,676],[659,644,660],[732,710,733],[755,770,769],[769,756,755],[710,732,731],[731,711,710],[689,688,684],[685,684,688],[688,687,685],[686,685,687],[729,712,730],[727,713,728],[705,704,692],[704,693,692],[749,740,750],[739,750,740],[712,729,728],[728,713,712],[691,690,706],[706,705,691],[705,692,691],[756,769,768],[768,757,756],[750,739,751],[738,751,739],[711,731,730],[730,712,711],[708,707,683],[684,683,707],[707,706,684],[689,684,706],[706,690,689],[702,701,694],[701,695,694],[697,699,698],[696,700,699],[699,697,696],[741,748,747],[747,742,741],[725,714,726],[695,701,700],[700,696,695],[716,723,722],[715,724,723],[723,716,715],[717,721,720],[761,764,763],[763,762,761],[719,718,720],[717,720,718],[764,761,765],[760,765,761],[743,746,745],[745,744,743],[721,717,722],[716,722,717],[765,760,766],[760,759,766],[767,766,759],[758,767,759],[742,747,746],[746,743,742],[724,715,725],[714,725,715],[757,768,767],[767,758,757],[740,749,748],[748,741,740],[713,727,726],[726,714,713],[693,704,703],[703,702,693],[702,694,693],[754,771,770],[770,755,754],[751,738,752],[738,737,752],[753,752,737],[736,753,737],[733,710,734],[678,734,710],[679,678,710],[680,679,710],[710,709,680],[681,680,709],[709,708,681],[682,681,708],[708,683,682],[805,814,806],[813,806,814],[831,822,821],[821,832,831],[664,674,665],[673,665,674],[648,654,649],[654,653,649],[650,649,653],[653,652,650],[651,650,652],[644,643,660],[921,920,919],[919,922,921],[922,919,918],[923,922,918],[918,924,923],[924,918,917],[925,924,917],[976,975,977],[971,981,972],[981,980,972],[973,972,980],[980,979,973],[974,973,979],[979,978,974],[975,974,978],[977,975,978],[945,944,957],[946,945,957],[957,956,946],[947,946,956],[956,955,947],[948,947,955],[949,948,955],[955,954,949],[950,949,954],[954,953,950],[951,950,953],[952,951,953],[964,988,965],[988,987,965],[966,965,987],[987,986,966],[967,966,986],[986,985,967],[1005,1004,1013],[913,912,911],[914,913,911],[911,910,914],[915,914,910],[916,915,910],[910,909,916],[917,916,909],[925,917,909],[926,925,909],[909,908,926],[927,926,908],[928,927,908],[908,907,928],[929,928,907],[930,929,907],[931,930,907],[907,906,931],[932,931,906],[933,932,906],[906,905,933],[934,933,905],[905,904,934],[935,934,904],[936,935,904],[904,903,936],[937,936,903],[903,902,937],[938,937,902],[939,938,902],[902,901,939],[940,939,901],[941,940,901],[967,985,968],[985,984,968],[969,968,984],[984,983,969],[970,969,983],[983,982,970],[971,970,982],[981,971,982],[1005,1013,1006],[1013,1012,1006],[1007,1006,1012],[1008,1007,1012],[1012,1011,1008],[1009,1008,1011],[1010,1009,1011],[1043,1045,1044],[958,898,897],[959,958,897],[897,896,959],[1232,1229,1228],[1227,1234,1233],[1227,1233,1228],[1232,1228,1233],[1041,1040,1046],[1235,1226,1225],[1225,1236,1235],[1234,1227,1226],[1226,1235,1234],[1039,1047,1040],[1046,1040,1047],[1231,1230,1229],[1229,1232,1231],[1045,1043,1042],[1042,1041,1045],[1041,1046,1045],[995,994,1019],[1019,1018,995],[996,995,1018],[997,996,1018],[1018,1017,997],[998,997,1017],[1237,1224,1223],[1222,1238,1223],[1237,1223,1238],[1238,1222,1239],[1021,1212,1211],[1212,1021,1213],[1214,1213,1021],[1061,1060,1059],[1021,1211,1210],[1210,1209,1021],[1209,1208,1021],[1055,1054,1119],[1214,1021,1215],[1216,1215,1021],[1217,1216,1021],[1218,1217,1021],[1219,1218,1021],[1220,1219,1021],[1021,1020,1222],[1239,1222,1020],[1020,1027,1239],[1050,1127,1126],[1126,1125,1050],[1051,1050,1125],[1125,1124,1051],[1124,1123,1051],[1052,1051,1123],[1123,1122,1052],[1122,1121,1052],[1053,1052,1121],[1121,1120,1053],[1120,1119,1053],[1119,1054,1053],[1220,1021,1221],[1236,1225,1224],[1224,1237,1236],[1239,1027,1026],[1037,1036,1035],[1038,1037,1035],[1035,1034,1038],[1039,1038,1034],[1034,1033,1039],[1047,1039,1033],[1033,1032,1047],[1032,1031,1047],[1048,1047,1031],[1031,1030,1048],[1030,1029,1048],[1049,1048,1029],[1029,1028,1049],[1028,1127,1049],[1127,1050,1049],[1021,1222,1221],[941,901,900],[942,941,900],[943,942,900],[900,899,943],[944,943,899],[957,944,899],[899,898,957],[898,958,957],[961,960,993],[993,992,961],[962,961,992],[992,991,962],[963,962,991],[991,990,963],[990,989,963],[964,963,989],[988,964,989],[998,1017,999],[1017,1016,999],[1000,999,1016],[1001,1000,1016],[1016,1015,1001],[1002,1001,1015],[1015,1014,1002],[1003,1002,1014],[1004,1003,1014],[1013,1004,1014],[1095,1094,1068],[1069,1068,1094],[1094,1093,1069],[1070,1069,1093],[1093,1092,1070],[1092,1071,1070],[1096,1095,1067],[1095,1068,1067],[1073,1089,1088],[1088,1087,1073],[1087,1074,1073],[1072,1090,1089],[1089,1073,1072],[1075,1085,1084],[1084,1076,1075],[1074,1087,1086],[1086,1085,1074],[1085,1075,1074],[1071,1092,1091],[1091,1090,1071],[1090,1072,1071],[1082,1078,1083],[1077,1083,1078],[1081,1080,1082],[1080,1079,1082],[1078,1082,1079],[1186,1189,1187],[1188,1187,1189],[839,838,866],[866,865,839],[840,839,865],[865,864,840],[841,840,864],[864,863,841],[880,879,889],[889,888,880],[881,880,888],[882,881,888],[888,887,882],[883,882,887],[841,863,842],[863,862,842],[862,861,842],[843,842,861],[861,860,843],[844,843,860],[860,859,844],[845,844,859],[859,858,845],[846,845,858],[858,857,846],[847,846,857],[857,856,847],[848,847,856],[856,855,848],[855,854,848],[849,848,854],[854,853,849],[850,849,853],[851,850,853],[852,851,853],[883,887,884],[885,884,887],[886,885,887],[1076,1084,1083],[1083,1077,1076],[1178,1194,1193],[1181,1180,1179],[1182,1181,1179],[1183,1182,1179],[1179,1178,1183],[1178,1193,1183],[1193,1192,1183],[1117,1102,1101],[1132,1025,1133],[1117,1101,1118],[1174,1173,1198],[1173,1172,1198],[1172,1171,1198],[1199,1198,1171],[1025,1132,1131],[1194,1178,1177],[1195,1194,1177],[1177,1176,1195],[1196,1195,1176],[1176,1175,1196],[1197,1196,1175],[1175,1174,1197],[1174,1198,1197],[1025,1131,1130],[1118,1101,1100],[1163,1151,1164],[1161,1152,1162],[1137,1150,1149],[1104,1115,1114],[1114,1105,1104],[1162,1152,1163],[1151,1163,1152],[1103,1116,1115],[1115,1104,1103],[1153,1160,1159],[1146,1139,1147],[1158,1154,1159],[1153,1159,1154],[1147,1139,1138],[1106,1113,1112],[1112,1107,1106],[1157,1156,1155],[1142,1141,1143],[1140,1144,1143],[1143,1141,1140],[1144,1140,1145],[1108,1111,1110],[1110,1109,1108],[1154,1158,1157],[1157,1155,1154],[1139,1146,1145],[1145,1140,1139],[1107,1112,1111],[1111,1108,1107],[1160,1153,1161],[1152,1161,1153],[1147,1138,1148],[1149,1148,1138],[1137,1149,1138],[1105,1114,1113],[1113,1106,1105],[1199,1171,1170],[1170,1169,1199],[1169,1168,1199],[1200,1199,1168],[1168,1167,1200],[1201,1200,1167],[1167,1166,1201],[1202,1201,1166],[1166,1165,1202],[1203,1202,1165],[1204,1203,1165],[1165,1164,1204],[1022,1204,1164],[1164,1151,1022],[1023,1022,1151],[1151,1150,1023],[1024,1023,1150],[1150,1137,1024],[1025,1024,1137],[1025,1137,1136],[1136,1135,1025],[1135,1134,1025],[1133,1025,1134],[1102,1117,1116],[1116,1103,1102],[1183,1192,1184],[1192,1191,1184],[1185,1184,1191],[1191,1190,1185],[1186,1185,1190],[1189,1186,1190],[837,836,869],[869,868,837],[838,837,868],[868,867,838],[866,838,867],[895,894,870],[871,870,894],[872,871,894],[894,893,872],[873,872,893],[874,873,893],[893,892,874],[875,874,892],[892,891,875],[876,875,891],[877,876,891],[891,890,877],[878,877,890],[879,878,890],[889,879,890],[1130,1129,1025],[1021,1208,1207],[1207,1206,1021],[1206,1205,1021],[1127,1028,1026],[1026,1128,1127],[1055,1119,1100],[1056,1055,1100],[1057,1056,1100],[1100,1099,1057],[1099,1098,1057],[1058,1057,1098],[1098,1097,1058],[1097,1096,1058],[1096,1067,1058],[1067,1066,1058],[1066,1065,1058],[1059,1058,1065],[1065,1064,1059],[1064,1063,1059],[1063,1062,1059],[1061,1059,1062],[1021,1205,1022],[1204,1022,1205],[1027,1020,1023],[1128,1026,1025],[1129,1128,1025],[1023,1024,1027],[1100,1119,1118],[1026,1028,1239]]}]},"english":{"text":"HAI YANG SHI YOU","aspect":11.173300091714289,"parts":[{"color":"ink","vertices":[[5.58665,-0.1020539],[5.5848451,-0.1691672],[5.5794295,-0.2280167],[5.5704033,-0.2786024],[5.5577666,-0.3209242],[5.5405172,-0.3575497],[5.5176514,-0.3910462],[5.4891691,-0.4214137],[5.4550709,-0.4486521],[5.4166004,-0.4711168],[5.3750006,-0.487163],[5.3302719,-0.4967907],[5.2824137,-0.5],[5.2442236,-0.4984355],[5.2079592,-0.493742],[5.1736202,-0.4859194],[5.141207,-0.4749679],[5.11108,-0.4611682],[5.083601,-0.444801],[5.0587695,-0.4258665],[5.0365856,-0.4043646],[5.0172097,-0.3809371],[5.0008023,-0.3562259],[4.9873635,-0.3302311],[4.9768936,-0.3029525],[4.969031,-0.269456],[4.9634149,-0.2248074],[4.9600451,-0.1690067],[4.9589217,-0.1020539],[4.9589217,0.4627728],[5.0693199,0.4627728],[5.0693199,-0.1020539],[5.0696409,-0.144456],[5.0706036,-0.1805199],[5.0722083,-0.2102455],[5.0744547,-0.2336329],[5.0782257,-0.2536906],[5.0844033,-0.2734275],[5.0929881,-0.2928434],[5.1039796,-0.3119384],[5.1174985,-0.3299101],[5.1336651,-0.3459563],[5.1524792,-0.360077],[5.1739412,-0.3722721],[5.197489,-0.3821004],[5.2225613,-0.3891207],[5.2491578,-0.3933328],[5.2772789,-0.3947368],[5.3107752,-0.3922096],[5.341945,-0.3846277],[5.370788,-0.3719913],[5.3973043,-0.3543004],[5.4204113,-0.3332798],[5.4390251,-0.3106547],[5.4531462,-0.2864249],[5.4627732,-0.2605905],[5.4692319,-0.2307044],[5.4738451,-0.1943196],[5.4766135,-0.1514362],[5.4775356,-0.1020539],[5.4775356,0.4627728],[5.58665,0.4627728],[4.2888322,0.4858793],[4.356146,0.4818277],[4.420732,0.4696727],[4.4825903,0.4494144],[4.5417204,0.4210527],[4.5963978,0.3855504],[4.6448974,0.3438704],[4.6872194,0.2960125],[4.7233636,0.2419769],[4.7522871,0.1836088],[4.7729467,0.1227536],[4.7853423,0.0594112],[4.7894739,-0.0064185],[4.7853823,-0.0722481],[4.7731071,-0.1355905],[4.752648,-0.1964457],[4.7240053,-0.2548139],[4.6882223,-0.3088896],[4.6463418,-0.3568678],[4.5983637,-0.3987484],[4.5442879,-0.4345315],[4.4859198,-0.4631739],[4.4250644,-0.4836329],[4.3617219,-0.4959082],[4.2958924,-0.5],[4.2299828,-0.4959483],[4.1663997,-0.4837933],[4.1051432,-0.463535],[4.0462133,-0.4351733],[3.9915759,-0.3997112],[3.9431966,-0.3581515],[3.9010753,-0.3104942],[3.8652121,-0.2567394],[3.8365697,-0.1986521],[3.8161107,-0.1379975],[3.8038351,-0.0747754],[3.7997435,-0.0089859],[3.8038355,0.0568838],[3.816111,0.1203466],[3.8365701,0.1814025],[3.8652121,0.2400514],[3.9009548,0.2944079],[3.9427153,0.3425867],[3.9904931,0.3845877],[4.0442879,0.4204108],[4.1021746,0.4490533],[4.1622276,0.4695122],[4.2244468,0.4817876],[4.2926833,-0.3921694],[4.3698253,-0.3853498],[4.4407896,-0.3648909],[4.5055762,-0.3307927],[4.5641851,-0.2830552],[4.6127649,-0.2250481],[4.6474648,-0.1601412],[4.6682848,-0.0883344],[4.6752249,-0.0096277],[4.6682047,0.0692394],[4.6471441,0.1415276],[4.612043,0.2072368],[4.5629014,0.2663671],[4.5038913,0.3152279],[4.4391849,0.3501284],[4.3687821,0.3710687],[4.2926833,0.3780488],[4.2151398,0.3710286],[4.1442557,0.3499679],[4.0800306,0.3148669],[4.0224649,0.2657253],[3.9750081,0.2065148],[3.9411106,0.1412067],[3.9207719,0.0698011],[3.9139925,-0.0077022],[3.9209725,-0.0851653],[3.9419129,-0.1564506],[3.9768134,-0.2215581],[4.0256743,-0.2804878],[4.084243,-0.3293485],[4.1482675,-0.364249],[4.2177475,-0.3851893],[3.7137361,0.4627728],[3.4133511,-0.0301669],[3.4133511,-0.4768935],[3.3055204,-0.4768935],[3.3055204,-0.0301669],[3.0000006,0.4627728],[3.1283703,0.4627728],[3.3581519,0.0917843],[3.5853664,0.4627728],[2.5661105,-0.4768935],[2.4557125,-0.4768935],[2.4557125,0.4627728],[2.5661105,0.4627728],[2.263158,-0.4768935],[2.15276,-0.4768935],[2.15276,-0.0314506],[1.7021824,-0.0314506],[1.7021824,-0.4768935],[1.5905007,-0.4768935],[1.5905007,0.4627728],[1.7021824,0.4627728],[1.7021824,0.07638],[2.15276,0.07638],[2.15276,0.4627728],[2.263158,0.4627728],[1.314506,0.2560976],[1.2897948,0.2879092],[1.2670091,0.3140243],[1.246149,0.3344432],[1.2272147,0.3491656],[1.2084806,0.3595556],[1.1882223,0.3669769],[1.1664396,0.3714297],[1.1431324,0.372914],[1.1200259,0.3709885],[1.0988449,0.3652118],[1.0795894,0.3555841],[1.0622596,0.3421053],[1.0479383,0.3256178],[1.0377089,0.3069641],[1.0315712,0.2861442],[1.0295252,0.263158],[1.0314508,0.2398508],[1.0372275,0.2180681],[1.0468552,0.1978098],[1.060334,0.1790758],[1.0807528,0.1582559],[1.1112005,0.1317395],[1.1516771,0.0995267],[1.2021825,0.0616175],[1.2539717,0.0214618],[1.2982994,-0.0174903],[1.3351656,-0.055239],[1.3645703,-0.0917843],[1.3870349,-0.1282092],[1.403081,-0.1655969],[1.4127088,-0.2039473],[1.4159181,-0.2432606],[1.4109037,-0.2935253],[1.3958603,-0.3403402],[1.3707882,-0.383705],[1.335687,-0.42362],[1.2939267,-0.4570363],[1.248877,-0.480905],[1.2005378,-0.4952262],[1.1489091,-0.5],[1.0602538,-0.4869223],[0.9817076,-0.4476893],[0.9132705,-0.382301],[0.8549425,-0.2907574],[0.9486523,-0.2368421],[0.9916562,-0.3047978],[1.0372275,-0.3533376],[1.0853661,-0.3824615],[1.1360721,-0.3921694],[1.1682448,-0.3895218],[1.1980105,-0.3815789],[1.2253693,-0.3683408],[1.2503211,-0.3498074],[1.271101,-0.3277439],[1.2859438,-0.3039153],[1.2948494,-0.2783216],[1.297818,-0.2509628],[1.2953309,-0.2230825],[1.2878693,-0.1959243],[1.2754335,-0.1694881],[1.2580234,-0.1437741],[1.2345157,-0.1169769],[1.2037871,-0.0872914],[1.1658378,-0.0547176],[1.1206678,-0.0192554],[1.0756982,0.0154445],[1.0383507,0.0457318],[1.0086251,0.0716063],[0.9865214,0.093068],[0.9694723,0.1126444],[0.9549104,0.1328627],[0.9428356,0.1537228],[0.933248,0.1752247],[0.9259469,0.1970476],[0.920732,0.2188704],[0.9176029,0.2406933],[0.9165599,0.2625161],[0.9206116,0.3075658],[0.9327666,0.3490052],[0.953025,0.3868341],[0.9813866,0.4210527],[1.0161668,0.4494143],[1.0556806,0.4696726],[1.099928,0.4818276],[1.1489091,0.4858793],[1.18742,0.4833521],[1.2233635,0.4757703],[1.2567397,0.4631339],[1.2875484,0.4454429],[1.316913,0.4227776],[1.3459566,0.3952182],[1.3746794,0.3627648],[1.4030812,0.3254172],[0.4775351,-0.0173299],[0.467787,-0.1252407],[0.4423939,-0.2204749],[0.4013557,-0.3030327],[0.3446725,-0.372914],[0.275072,-0.4285141],[0.1952822,-0.4682285],[0.105303,-0.4920571],[0.0051345,-0.5],[-0.1094354,-0.4907333],[-0.2118103,-0.4629332],[-0.30199,-0.4165998],[-0.3799746,-0.351733],[-0.4428758,-0.2744304],[-0.4878052,-0.1907895],[-0.5147628,-0.1008103],[-0.5237487,-0.0044929],[-0.5147628,0.091664],[-0.4878051,0.1811619],[-0.4428757,0.2640005],[-0.3799746,0.3401798],[-0.3028725,0.4039233],[-0.2153404,0.4494545],[-0.1173783,0.4767732],[-0.0089861,0.4858793],[0.0515482,0.4830312],[0.1099163,0.4744866],[0.1661182,0.4602456],[0.2201538,0.4403081],[0.2728255,0.4145138],[0.3249356,0.3827021],[0.3764841,0.3448731],[0.4274709,0.301027],[0.3427469,0.2201541],[0.3027918,0.2558168],[0.2612321,0.2870667],[0.2180678,0.313904],[0.1732989,0.3363286],[0.1274067,0.3540196],[0.0808727,0.366656],[0.0336968,0.3742378],[-0.0141209,0.3767651],[-0.0621793,0.3735559],[-0.1100773,0.3639281],[-0.1578147,0.3478819],[-0.2053918,0.3254172],[-0.2503212,0.2974969],[-0.2901158,0.2650835],[-0.3247756,0.2281772],[-0.3543006,0.1867779],[-0.3778886,0.1422497],[-0.3947371,0.0959563],[-0.4048462,0.0478979],[-0.4082159,-0.0019255],[-0.4007946,-0.0783457],[-0.3785304,-0.1497112],[-0.3414235,-0.2160222],[-0.2894739,-0.2772786],[-0.2263722,-0.3286666],[-0.155809,-0.3653723],[-0.0777843,-0.3873957],[0.0077019,-0.3947368],[0.0715659,-0.3902038],[0.1309369,-0.3766046],[0.1858149,-0.3539393],[0.2362,-0.322208],[0.2796853,-0.2826139],[0.3138637,-0.2363607],[0.3387353,-0.1834483],[0.3543002,-0.1238768],[0.0616172,-0.1238768],[0.0616172,-0.0173299],[-0.6944804,-0.4768935],[-0.7278565,-0.4768935],[-1.323492,0.2047497],[-1.323492,-0.4768935],[-1.4364573,-0.4768935],[-1.4364573,0.4627728],[-1.4030812,0.4627728],[-0.8035947,-0.2278562],[-0.8035947,0.4627728],[-0.6944804,0.4627728],[-1.5584086,-0.4768935],[-1.675225,-0.4768935],[-1.8202828,-0.1623876],[-2.2079592,-0.1623876],[-2.3517334,-0.4768935],[-2.4736845,-0.4768935],[-2.0295255,0.5],[-1.9961493,0.5],[-1.8703469,-0.050706],[-2.0128373,0.2663671],[-2.1566114,-0.050706],[-2.5134793,0.4627728],[-2.8138646,-0.0301669],[-2.8138646,-0.4768935],[-2.921695,-0.4768935],[-2.921695,-0.0301669],[-3.2272148,0.4627728],[-3.0988451,0.4627728],[-2.8690635,0.0917843],[-2.641849,0.4627728],[-3.6611045,-0.4768935],[-3.7715024,-0.4768935],[-3.7715024,0.4627728],[-3.6611045,0.4627728],[-3.8793331,-0.4768935],[-3.9961495,-0.4768935],[-4.1412073,-0.1623876],[-4.5288837,-0.1623876],[-4.6726579,-0.4768935],[-4.794609,-0.4768935],[-4.35045,0.5],[-4.3170737,0.5],[-4.1912714,-0.050706],[-4.3337618,0.2663671],[-4.4775359,-0.050706],[-4.9139928,-0.4768935],[-5.0243909,-0.4768935],[-5.0243909,-0.0314506],[-5.4749688,-0.0314506],[-5.4749688,-0.4768935],[-5.58665,-0.4768935],[-5.58665,0.4627728],[-5.4749688,0.4627728],[-5.4749688,0.07638],[-5.0243909,0.07638],[-5.0243909,0.4627728],[-4.9139928,0.4627728]],"faces":[[27,26,33],[33,32,27],[28,27,32],[32,31,28],[29,28,31],[31,30,29],[15,44,16],[44,43,16],[16,43,17],[43,42,17],[18,17,42],[42,41,18],[18,41,19],[41,40,19],[20,19,40],[21,20,40],[40,39,21],[22,21,39],[39,38,22],[23,22,38],[38,37,23],[24,23,37],[37,36,24],[25,24,36],[36,35,25],[26,25,35],[35,34,26],[33,26,34],[11,48,12],[47,12,48],[12,47,13],[46,13,47],[49,10,9],[50,49,9],[10,49,11],[48,11,49],[4,3,55],[56,55,3],[3,2,56],[57,56,2],[2,1,57],[58,57,1],[1,0,58],[59,58,0],[60,59,0],[0,61,60],[50,9,8],[51,50,8],[8,7,51],[52,51,7],[7,6,52],[53,52,6],[6,5,53],[54,53,5],[5,4,54],[4,55,54],[13,46,14],[46,45,14],[15,14,45],[44,15,45],[93,137,94],[137,136,94],[95,94,136],[96,95,136],[136,135,96],[97,96,135],[135,134,97],[98,97,134],[99,98,134],[134,133,99],[100,99,133],[133,132,100],[101,100,132],[102,101,132],[132,131,102],[103,102,131],[90,139,91],[138,91,139],[105,130,129],[106,105,129],[127,108,128],[87,110,141],[87,141,88],[140,88,141],[108,127,109],[88,140,89],[90,89,140],[139,90,140],[106,129,128],[107,106,128],[128,108,107],[91,138,92],[93,92,138],[137,93,138],[103,131,130],[104,103,130],[130,105,104],[125,63,126],[84,112,111],[84,111,85],[124,64,125],[63,125,64],[82,81,113],[81,114,113],[122,67,123],[66,123,67],[112,84,83],[83,82,112],[82,113,112],[123,66,124],[66,65,124],[64,124,65],[79,78,115],[116,115,78],[78,77,116],[77,76,116],[117,116,76],[76,75,117],[118,117,75],[75,74,118],[74,73,118],[119,118,73],[73,72,119],[120,119,72],[72,71,120],[71,70,120],[121,120,70],[69,121,70],[114,81,80],[80,79,114],[79,115,114],[121,69,122],[69,68,122],[67,122,68],[110,87,86],[86,85,110],[85,111,110],[109,127,126],[62,109,126],[126,63,62],[143,142,149],[142,150,149],[146,145,144],[144,143,146],[143,149,146],[147,146,149],[148,147,149],[153,152,151],[151,154,153],[160,159,158],[161,160,158],[158,163,161],[163,162,161],[157,156,155],[155,166,157],[164,157,166],[166,165,164],[163,158,157],[157,164,163],[211,210,213],[212,211,213],[242,241,184],[243,242,184],[184,183,243],[244,243,183],[183,182,244],[245,244,182],[246,245,182],[176,251,177],[251,176,175],[175,252,251],[207,216,208],[216,215,208],[232,190,233],[190,189,233],[234,233,189],[250,178,177],[177,251,250],[208,215,209],[215,214,209],[210,209,214],[213,210,214],[234,189,235],[189,188,235],[236,235,188],[188,187,236],[237,236,187],[187,186,237],[238,237,186],[239,238,186],[186,185,239],[240,239,185],[241,240,185],[184,241,185],[246,182,181],[247,246,181],[181,180,247],[248,247,180],[180,179,248],[249,248,179],[179,178,249],[178,250,249],[173,253,174],[206,218,217],[172,254,173],[253,173,254],[218,206,205],[205,219,218],[231,230,192],[191,231,192],[254,172,255],[202,201,222],[223,222,201],[201,200,223],[224,223,200],[200,199,224],[225,224,199],[199,198,225],[198,197,225],[226,225,197],[197,196,226],[168,167,260],[260,259,168],[219,205,204],[220,219,204],[204,203,220],[221,220,203],[203,202,221],[202,222,221],[226,196,227],[196,195,227],[228,227,195],[195,194,228],[229,228,194],[194,193,229],[230,229,193],[192,230,193],[168,259,169],[259,258,169],[170,169,258],[258,257,170],[171,170,257],[257,256,171],[172,171,256],[255,172,256],[206,217,207],[216,207,217],[231,191,232],[190,232,191],[252,175,174],[174,253,252],[314,313,277],[278,277,313],[273,317,274],[317,316,274],[275,274,316],[316,315,275],[276,275,315],[277,276,315],[314,277,315],[278,313,312],[279,278,312],[312,311,279],[311,310,279],[280,279,310],[310,309,280],[309,281,280],[271,319,272],[318,272,319],[307,306,282],[306,283,282],[303,302,285],[270,321,320],[284,304,303],[303,285,284],[270,320,271],[319,271,320],[283,306,305],[305,304,283],[304,284,283],[272,318,273],[317,273,318],[281,309,308],[308,307,281],[307,282,281],[268,323,269],[322,269,323],[286,301,300],[287,299,288],[297,289,298],[267,325,324],[288,299,298],[298,289,288],[267,324,268],[323,268,324],[299,287,300],[286,300,287],[295,291,296],[263,262,330],[262,261,330],[292,294,293],[326,266,265],[327,326,265],[265,264,327],[328,327,264],[264,263,328],[329,328,263],[263,330,329],[294,292,295],[291,295,292],[325,267,266],[266,326,325],[332,331,330],[330,261,332],[296,291,297],[291,290,297],[289,297,290],[321,270,269],[269,322,321],[285,302,301],[301,286,285],[336,335,337],[338,337,335],[335,339,338],[334,333,340],[333,342,340],[341,340,342],[334,340,335],[339,335,340],[348,347,346],[346,353,348],[353,349,348],[350,352,351],[345,344,343],[345,343,351],[350,351,343],[353,346,345],[345,351,353],[349,353,352],[352,350,349],[355,354,361],[354,362,361],[358,357,356],[356,355,358],[355,361,358],[359,358,361],[360,359,361],[365,364,363],[363,366,365],[372,371,370],[370,377,372],[377,373,372],[374,376,375],[369,368,367],[369,367,375],[374,375,367],[377,370,369],[369,375,377],[373,377,376],[376,374,373],[383,382,381],[384,383,381],[381,386,384],[386,385,384],[380,379,378],[378,389,380],[387,380,389],[389,388,387],[386,381,380],[380,387,386]]}]},"cnooc":{"aspect":1.1081984669973826,"parts":[{"color":"blue","vertices":[[-0.5509409,0.0113168],[-0.5460917,0.0380472],[-0.5396373,0.0642057],[-0.5316296,0.089742],[-0.5221203,0.1146059],[-0.5111611,0.1387471],[-0.4988037,0.1621152],[-0.4850998,0.1846601],[-0.4701013,0.2063313],[-0.4538598,0.2270787],[-0.436427,0.246852],[-0.4178547,0.2656008],[-0.3981947,0.2832749],[-0.3774986,0.299824],[-0.3558182,0.3151979],[-0.3332052,0.3293462],[-0.3097114,0.3422187],[-0.2853885,0.3537652],[-0.2602881,0.3639352],[-0.2344622,0.3726786],[-0.2079623,0.379945],[-0.1808402,0.3856841],[-0.1531476,0.3898458],[-0.1249364,0.3923796],[-0.0962581,0.3932354],[-0.0734186,0.3926932],[-0.0508676,0.3910833],[-0.0286312,0.388431],[-0.0067355,0.3847616],[0.0147937,0.3801005],[0.0359303,0.374473],[0.0566482,0.3679042],[0.0769215,0.3604197],[0.0967242,0.3520444],[0.1160303,0.342804],[0.1348138,0.3327234],[0.1530486,0.3218282],[0.1707087,0.3101436],[0.1877683,0.2976948],[0.2042011,0.2845073],[0.2199814,0.2706061],[0.235083,0.2560167],[0.2494799,0.2407643],[0.2631462,0.2248743],[0.2760558,0.2083719],[0.2881827,0.1912824],[0.299501,0.1736312],[0.3099845,0.1554435],[0.3196073,0.1367446],[0.3189875,0.1367446],[0.317199,0.1367446],[0.314348,0.1367446],[0.3105408,0.1367446],[0.3058836,0.1367446],[0.3004826,0.1367446],[0.2944441,0.1367446],[0.2878744,0.1367446],[0.2808797,0.1367446],[0.2735662,0.1367446],[0.2660402,0.1367446],[0.2584081,0.1367446],[0.2507759,0.1367446],[0.24325,0.1367446],[0.2359365,0.1367446],[0.2289417,0.1367446],[0.2223721,0.1367446],[0.2163336,0.1367446],[0.2109325,0.1367446],[0.2062753,0.1367446],[0.2024681,0.1367446],[0.1996171,0.1367446],[0.1978286,0.1367446],[0.1972088,0.1367446],[0.1915125,0.1512059],[0.1850773,0.1653],[0.177926,0.1790051],[0.1700817,0.1922988],[0.1615671,0.2051592],[0.1524053,0.2175643],[0.1426192,0.2294918],[0.1322317,0.2409198],[0.1212657,0.2518262],[0.1097442,0.262189],[0.0976901,0.271986],[0.0851263,0.2811951],[0.0720758,0.2897944],[0.0585614,0.2977617],[0.0446061,0.3050749],[0.0302329,0.311712],[0.0154646,0.317651],[0.0003243,0.3228697],[-0.0151653,0.3273462],[-0.0309811,0.3310582],[-0.0471003,0.3339837],[-0.0634998,0.3361007],[-0.0801568,0.337387],[-0.0970483,0.3378207],[-0.1183919,0.3371273],[-0.1393497,0.3350774],[-0.159875,0.3317154],[-0.1799217,0.3270863],[-0.199443,0.3212347],[-0.2183928,0.3142054],[-0.2367245,0.3060431],[-0.2543916,0.2967927],[-0.2713478,0.2864989],[-0.2875465,0.2752065],[-0.3029415,0.2629601],[-0.3174861,0.2498045],[-0.3311341,0.2357846],[-0.3438389,0.220945],[-0.3555541,0.2053306],[-0.3662333,0.188986],[-0.37583,0.171956],[-0.3842978,0.1542854],[-0.3915903,0.136019],[-0.397661,0.1172014],[-0.4024635,0.0978775],[-0.4059514,0.078092],[-0.4080781,0.0578896],[-0.4087974,0.0373154],[-0.4080782,0.0167436],[-0.4059514,-0.0034563],[-0.4024635,-0.0232395],[-0.397661,-0.0425614],[-0.3915903,-0.0613771],[-0.3842978,-0.0796419],[-0.37583,-0.097311],[-0.3662333,-0.1143396],[-0.3555541,-0.130683],[-0.3438389,-0.1462965],[-0.3311341,-0.1611351],[-0.3174861,-0.1751543],[-0.3029415,-0.1883092],[-0.2875466,-0.200555],[-0.2713478,-0.2118471],[-0.2543916,-0.2221405],[-0.2367245,-0.2313906],[-0.2183928,-0.2395526],[-0.1994431,-0.2465818],[-0.1799217,-0.2524332],[-0.159875,-0.2570623],[-0.1393497,-0.2604242],[-0.1183919,-0.2624742],[-0.0970483,-0.2631674],[-0.0815307,-0.2628017],[-0.0662095,-0.2617159],[-0.0511023,-0.259927],[-0.0362269,-0.2574521],[-0.021601,-0.2543084],[-0.0072423,-0.2505129],[0.0068315,-0.2460825],[0.0206026,-0.2410345],[0.0340534,-0.2353859],[0.0471662,-0.2291537],[0.0599233,-0.222355],[0.0723069,-0.2150069],[0.0842993,-0.2071265],[0.0958829,-0.1987307],[0.10704,-0.1898368],[0.1177527,-0.1804616],[0.1280035,-0.1706225],[0.1377746,-0.1603362],[0.1470483,-0.1496201],[0.1558068,-0.138491],[0.1640326,-0.1269662],[0.1717079,-0.1150626],[0.1788148,-0.1027974],[0.1853358,-0.0901875],[0.1862286,-0.0901875],[0.1888052,-0.0901875],[0.1929123,-0.0901875],[0.1983969,-0.0901875],[0.205106,-0.0901875],[0.2128866,-0.0901875],[0.2215854,-0.0901875],[0.2310497,-0.0901875],[0.2411261,-0.0901875],[0.2516617,-0.0901875],[0.2625034,-0.0901875],[0.2734981,-0.0901875],[0.2844929,-0.0901875],[0.2953346,-0.0901875],[0.3058701,-0.0901875],[0.3159466,-0.0901875],[0.3254108,-0.0901875],[0.3341097,-0.0901875],[0.3418902,-0.0901875],[0.3485993,-0.0901875],[0.3540839,-0.0901875],[0.3581911,-0.0901875],[0.3607676,-0.0901875],[0.3616604,-0.0901875],[0.3613522,-0.0936871],[0.3610165,-0.0971792],[0.3606535,-0.1006637],[0.3602633,-0.1041405],[0.3598458,-0.1076095],[0.3594012,-0.1110704],[0.3589296,-0.1145233],[0.358431,-0.1179679],[0.3579057,-0.1214043],[0.3573535,-0.1248321],[0.3567746,-0.1282513],[0.3561692,-0.1316618],[0.3555372,-0.1350634],[0.3548787,-0.1384561],[0.354194,-0.1418397],[0.353483,-0.145214],[0.3527457,-0.148579],[0.3519824,-0.1519344],[0.351193,-0.1552803],[0.3503777,-0.1586164],[0.3495366,-0.1619427],[0.3486698,-0.165259],[0.3477773,-0.1685652],[0.3468592,-0.171861],[0.3468003,-0.171861],[0.3466303,-0.171861],[0.3463592,-0.171861],[0.3459973,-0.171861],[0.3455545,-0.171861],[0.3450411,-0.171861],[0.3444671,-0.171861],[0.3438426,-0.171861],[0.3431777,-0.171861],[0.3424825,-0.171861],[0.3417671,-0.171861],[0.3410416,-0.171861],[0.3403161,-0.171861],[0.3396007,-0.171861],[0.3389054,-0.171861],[0.3382405,-0.171861],[0.337616,-0.171861],[0.3370421,-0.171861],[0.3365287,-0.171861],[0.3360859,-0.171861],[0.335724,-0.171861],[0.3354529,-0.171861],[0.3352829,-0.171861],[0.3352237,-0.171861],[0.3127919,-0.1726823],[0.2912872,-0.1750522],[0.27061,-0.1788299],[0.2506606,-0.1838747],[0.2313394,-0.1900458],[0.2125467,-0.1972023],[0.1941829,-0.2052036],[0.1761483,-0.2139088],[0.1583433,-0.2231772],[0.1406681,-0.2328679],[0.1230232,-0.2428402],[0.1053089,-0.2529532],[0.0874255,-0.2630663],[0.0692734,-0.2730386],[0.0507529,-0.2827293],[0.0317644,-0.2919977],[0.0122082,-0.3007029],[-0.0080153,-0.3087041],[-0.0290059,-0.3158607],[-0.0508631,-0.3220318],[-0.0736866,-0.3270766],[-0.0975761,-0.3308544],[-0.1226312,-0.3332243],[-0.1489515,-0.3340454],[-0.171178,-0.3333289],[-0.1936863,-0.3311996],[-0.2163729,-0.3276881],[-0.2391345,-0.3228248],[-0.2618677,-0.3166403],[-0.2844692,-0.3091651],[-0.3068356,-0.3004297],[-0.3288636,-0.2904646],[-0.3504497,-0.2793004],[-0.3714907,-0.2669675],[-0.3918832,-0.2534964],[-0.4115238,-0.2389177],[-0.4303091,-0.2232618],[-0.4481358,-0.2065594],[-0.4649006,-0.1888408],[-0.4805001,-0.1701366],[-0.4948309,-0.1504774],[-0.5077896,-0.1298935],[-0.5192729,-0.1084157],[-0.5291775,-0.0860742],[-0.5374,-0.0628997],[-0.543837,-0.0389227],[-0.5483851,-0.0141737]],"faces":[[23,25,24],[23,26,25],[22,26,23],[22,27,26],[21,27,22],[21,28,27],[20,28,21],[20,29,28],[20,30,29],[19,30,20],[19,31,30],[18,31,19],[18,32,31],[17,32,18],[17,33,32],[16,33,17],[16,34,33],[16,96,34],[96,35,34],[15,97,16],[97,96,16],[95,35,96],[94,35,95],[15,98,97],[93,35,94],[15,99,98],[92,35,93],[92,36,35],[15,100,99],[91,36,92],[14,100,15],[90,36,91],[14,101,100],[89,36,90],[89,37,36],[14,102,101],[88,37,89],[13,102,14],[13,103,102],[87,37,88],[87,38,37],[13,104,103],[86,38,87],[12,104,13],[85,38,86],[85,39,38],[12,105,104],[84,39,85],[12,106,105],[84,40,39],[11,106,12],[83,40,84],[11,107,106],[82,40,83],[82,41,40],[10,107,11],[10,108,107],[81,41,82],[81,42,41],[80,42,81],[10,109,108],[9,109,10],[79,42,80],[79,43,42],[9,110,109],[78,43,79],[8,110,9],[78,44,43],[8,111,110],[77,44,78],[77,45,44],[7,111,8],[7,112,111],[76,45,77],[75,45,76],[75,46,45],[7,113,112],[6,113,7],[74,46,75],[74,47,46],[6,114,113],[73,47,74],[5,114,6],[73,48,47],[5,115,114],[72,48,73],[4,115,5],[71,48,72],[70,48,71],[69,48,70],[68,48,69],[67,48,68],[66,48,67],[65,48,66],[64,48,65],[63,48,64],[62,48,63],[61,48,62],[60,48,61],[59,48,60],[58,48,59],[57,48,58],[56,48,57],[55,48,56],[54,48,55],[53,48,54],[52,48,53],[51,48,52],[50,48,51],[49,48,50],[4,116,115],[4,117,116],[3,117,4],[3,118,117],[2,118,3],[2,119,118],[1,119,2],[1,120,119],[0,120,1],[0,121,120],[0,122,121],[287,122,0],[287,123,122],[286,123,287],[286,124,123],[285,124,286],[285,125,124],[285,126,125],[284,126,285],[284,127,126],[283,127,284],[167,169,168],[167,170,169],[167,171,170],[167,172,171],[167,173,172],[167,174,173],[167,175,174],[167,176,175],[167,177,176],[167,178,177],[167,179,178],[167,180,179],[167,181,180],[167,182,181],[167,183,182],[167,184,183],[167,185,184],[167,186,185],[167,187,186],[167,188,187],[167,189,188],[167,190,189],[167,191,190],[167,192,191],[167,193,192],[167,194,193],[167,195,194],[283,128,127],[167,196,195],[166,196,167],[166,197,196],[166,198,197],[282,128,283],[166,199,198],[282,129,128],[166,200,199],[165,200,166],[165,201,200],[165,202,201],[165,203,202],[164,203,165],[164,204,203],[281,129,282],[281,130,129],[164,205,204],[164,206,205],[164,207,206],[163,207,164],[163,208,207],[163,209,208],[281,131,130],[163,210,209],[162,210,163],[280,131,281],[162,211,210],[162,212,211],[162,213,212],[161,213,162],[280,132,131],[161,214,213],[161,215,214],[161,216,215],[279,132,280],[160,241,161],[241,240,161],[240,216,161],[239,216,240],[238,216,239],[237,216,238],[236,216,237],[235,216,236],[234,216,235],[233,216,234],[232,216,233],[231,216,232],[230,216,231],[229,216,230],[228,216,229],[227,216,228],[226,216,227],[225,216,226],[224,216,225],[223,216,224],[222,216,223],[221,216,222],[220,216,221],[219,216,220],[218,216,219],[217,216,218],[160,242,241],[160,243,242],[279,133,132],[160,244,243],[159,244,160],[159,245,244],[279,134,133],[278,134,279],[158,245,159],[158,246,245],[158,247,246],[157,247,158],[278,135,134],[157,248,247],[277,135,278],[156,248,157],[277,136,135],[156,249,248],[155,249,156],[277,137,136],[154,249,155],[154,250,249],[276,137,277],[153,250,154],[276,138,137],[153,251,250],[152,251,153],[275,138,276],[275,139,138],[151,251,152],[151,252,251],[150,252,151],[275,140,139],[149,252,150],[275,141,140],[149,253,252],[274,141,275],[148,253,149],[274,142,141],[147,253,148],[146,253,147],[274,143,142],[145,253,146],[274,144,143],[144,253,145],[144,254,253],[274,254,144],[273,254,274],[273,255,254],[272,255,273],[272,256,255],[271,256,272],[271,257,256],[270,257,271],[270,258,257],[270,259,258],[269,259,270],[269,260,259],[268,260,269],[268,261,260],[267,261,268],[267,262,261],[266,262,267],[266,263,262],[265,263,266],[265,264,263]]},{"color":"blue","vertices":[[0.3290847,-0.2226232],[0.3277577,-0.2257359],[0.3264074,-0.2288367],[0.3250338,-0.2319256],[0.3236371,-0.2350025],[0.3222174,-0.2380672],[0.3207748,-0.2411197],[0.3193094,-0.2441597],[0.3178213,-0.2471872],[0.3163106,-0.2502022],[0.3147773,-0.2532044],[0.3132217,-0.2561938],[0.3116437,-0.2591703],[0.3100435,-0.2621337],[0.3084212,-0.265084],[0.3067769,-0.268021],[0.3051107,-0.2709446],[0.3034227,-0.2738548],[0.3017131,-0.2767513],[0.2999818,-0.2796341],[0.298229,-0.2825031],[0.2964548,-0.2853582],[0.2946594,-0.2881992],[0.2928427,-0.2910261],[0.291005,-0.2938387],[0.2712839,-0.2955378],[0.252408,-0.2981614],[0.2342845,-0.301621],[0.2168209,-0.3058279],[0.1999245,-0.3106935],[0.1835026,-0.3161291],[0.1674627,-0.3220462],[0.151712,-0.3283562],[0.1361579,-0.3349703],[0.1207078,-0.3418],[0.105269,-0.3487566],[0.089749,-0.3557516],[0.074055,-0.3626963],[0.0580943,-0.369502],[0.0417745,-0.3760802],[0.0250028,-0.3823422],[0.0076865,-0.3881994],[-0.0102669,-0.3935632],[-0.0289502,-0.398345],[-0.0484559,-0.402456],[-0.0688766,-0.4058078],[-0.0903051,-0.4083117],[-0.112834,-0.409879],[-0.1365558,-0.4104211],[-0.1592515,-0.4098274],[-0.1822239,-0.4080437],[-0.2053724,-0.4050663],[-0.2285965,-0.4008915],[-0.2517956,-0.3955156],[-0.2748691,-0.3889349],[-0.2977166,-0.3811457],[-0.3202375,-0.3721441],[-0.3423311,-0.3619267],[-0.3638971,-0.3504895],[-0.3848348,-0.3378289],[-0.4050436,-0.3239413],[-0.424423,-0.3088227],[-0.4428725,-0.2924697],[-0.4602915,-0.2748783],[-0.4765794,-0.256045],[-0.4916358,-0.235966],[-0.50536,-0.2146376],[-0.5176515,-0.192056],[-0.5284097,-0.1682176],[-0.5375342,-0.1431187],[-0.5449242,-0.1167555],[-0.5504794,-0.0891243],[-0.5540992,-0.0602213],[-0.5467329,-0.084936],[-0.5379332,-0.1085248],[-0.5277787,-0.1309944],[-0.5163475,-0.1523514],[-0.5037181,-0.1726022],[-0.4899689,-0.1917536],[-0.4751783,-0.2098121],[-0.4594246,-0.2267843],[-0.4427861,-0.2426768],[-0.4253414,-0.2574962],[-0.4071686,-0.2712491],[-0.3883462,-0.283942],[-0.3689527,-0.2955817],[-0.3490663,-0.3061746],[-0.3287653,-0.3157273],[-0.3081283,-0.3242466],[-0.2872336,-0.3317388],[-0.2661594,-0.3382107],[-0.2449843,-0.3436689],[-0.2237865,-0.3481198],[-0.2026445,-0.3515702],[-0.1816367,-0.3540266],[-0.1608413,-0.3554956],[-0.1403368,-0.3559838],[-0.1138919,-0.3553235],[-0.0887948,-0.3534171],[-0.0649433,-0.3503766],[-0.0422354,-0.3463136],[-0.0205688,-0.3413402],[0.0001586,-0.3355681],[0.0200489,-0.3291093],[0.0392043,-0.3220756],[0.0577268,-0.3145788],[0.0757187,-0.3067308],[0.093282,-0.2986434],[0.110519,-0.2904286],[0.1275318,-0.2821981],[0.1444224,-0.2740639],[0.1612931,-0.2661378],[0.178246,-0.2585316],[0.1953832,-0.2513572],[0.2128069,-0.2447265],[0.2306192,-0.2387513],[0.2489222,-0.2335435],[0.2678182,-0.2292149],[0.2874091,-0.2258774],[0.3077973,-0.2236429]],"faces":[[71,73,72],[71,74,73],[70,74,71],[70,75,74],[69,75,70],[69,76,75],[68,76,69],[68,77,76],[67,77,68],[67,78,77],[67,79,78],[66,79,67],[66,80,79],[65,80,66],[119,1,0],[118,1,119],[118,2,1],[117,2,118],[65,81,80],[117,3,2],[116,3,117],[116,4,3],[115,4,116],[115,5,4],[64,81,65],[115,6,5],[114,6,115],[114,7,6],[64,82,81],[114,8,7],[113,8,114],[113,9,8],[113,10,9],[112,10,113],[112,11,10],[63,82,64],[112,12,11],[63,83,82],[111,12,112],[111,13,12],[111,14,13],[111,15,14],[110,15,111],[110,16,15],[110,17,16],[63,84,83],[110,18,17],[109,18,110],[62,84,63],[109,19,18],[109,20,19],[108,20,109],[108,21,20],[62,85,84],[108,22,21],[108,23,22],[107,23,108],[107,24,23],[61,85,62],[107,25,24],[107,26,25],[61,86,85],[107,27,26],[106,27,107],[106,28,27],[106,29,28],[61,87,86],[105,29,106],[60,87,61],[105,30,29],[104,30,105],[60,88,87],[104,31,30],[104,32,31],[103,32,104],[59,88,60],[59,89,88],[103,33,32],[102,33,103],[59,90,89],[102,34,33],[101,34,102],[58,90,59],[58,91,90],[100,34,101],[100,35,34],[58,92,91],[99,35,100],[58,93,92],[99,36,35],[98,36,99],[57,93,58],[57,94,93],[97,36,98],[57,95,94],[96,36,97],[57,96,95],[96,37,36],[57,37,96],[56,37,57],[56,38,37],[56,39,38],[55,39,56],[55,40,39],[54,40,55],[54,41,40],[54,42,41],[53,42,54],[53,43,42],[52,43,53],[52,44,43],[51,44,52],[51,45,44],[50,45,51],[50,46,45],[49,46,50],[49,47,46],[48,47,49]]},{"color":"blue","vertices":[[0.2533855,-0.3431708],[0.2426365,-0.3549828],[0.2314715,-0.3664178],[0.2199017,-0.3774646],[0.2079387,-0.3881121],[0.1955939,-0.3983491],[0.1828788,-0.4081644],[0.1698048,-0.4175469],[0.1563833,-0.4264854],[0.1426259,-0.4349686],[0.128544,-0.4429856],[0.1141491,-0.450525],[0.0994525,-0.4575757],[0.0844658,-0.4641265],[0.0692004,-0.4701663],[0.0536679,-0.4756839],[0.0378795,-0.4806681],[0.0218468,-0.4851078],[0.0055813,-0.4889918],[-0.0109057,-0.4923089],[-0.0276026,-0.4950479],[-0.044498,-0.4971977],[-0.0615804,-0.4987471],[-0.0788384,-0.4996849],[-0.0962606,-0.5],[-0.119895,-0.4994194],[-0.1432193,-0.4976962],[-0.1662046,-0.4948584],[-0.1888222,-0.4909341],[-0.2110432,-0.4859513],[-0.2328388,-0.479938],[-0.2541802,-0.4729222],[-0.2750384,-0.464932],[-0.2953847,-0.4559954],[-0.3151902,-0.4461403],[-0.3344261,-0.4353948],[-0.3530636,-0.423787],[-0.3710738,-0.4113449],[-0.3884278,-0.3980964],[-0.405097,-0.3840696],[-0.4210523,-0.3692925],[-0.436265,-0.3537932],[-0.4507062,-0.3375996],[-0.4643471,-0.3207398],[-0.4771589,-0.3032419],[-0.4891127,-0.2851337],[-0.5001798,-0.2664434],[-0.5103311,-0.2471989],[-0.519538,-0.2274283],[-0.5077398,-0.243416],[-0.4952437,-0.2588224],[-0.4820954,-0.2736387],[-0.4683407,-0.2878562],[-0.4540257,-0.3014659],[-0.4391961,-0.3144591],[-0.4238978,-0.326827],[-0.4081767,-0.3385608],[-0.3920786,-0.3496517],[-0.3756494,-0.3600909],[-0.3589349,-0.3698695],[-0.3419811,-0.3789789],[-0.3248337,-0.38741],[-0.3075387,-0.3951542],[-0.290142,-0.4022027],[-0.2726893,-0.4085466],[-0.2552265,-0.4141771],[-0.2377996,-0.4190855],[-0.2204543,-0.4232629],[-0.2032366,-0.4267005],[-0.1861923,-0.4293896],[-0.1693672,-0.4313212],[-0.1528073,-0.4324866],[-0.1365584,-0.4328771],[-0.1080742,-0.4324401],[-0.0819403,-0.4311785],[-0.0579815,-0.4291658],[-0.0360221,-0.4264751],[-0.015887,-0.4231797],[0.0025995,-0.4193531],[0.0196126,-0.4150683],[0.0353278,-0.4103988],[0.0499205,-0.4054179],[0.063566,-0.4001988],[0.0764399,-0.3948149],[0.0887175,-0.3893393],[0.1005741,-0.3838455],[0.1121853,-0.3784068],[0.1237265,-0.3730963],[0.1353729,-0.3679875],[0.1473001,-0.3631536],[0.1596835,-0.3586679],[0.1726984,-0.3546037],[0.1865203,-0.3510344],[0.2013245,-0.3480331],[0.2172865,-0.3456732],[0.2345817,-0.344028]],"faces":[[47,49,48],[47,50,49],[46,50,47],[46,51,50],[45,51,46],[45,52,51],[44,52,45],[44,53,52],[44,54,53],[43,54,44],[43,55,54],[42,55,43],[42,56,55],[41,56,42],[41,57,56],[95,1,0],[94,1,95],[93,1,94],[92,1,93],[41,58,57],[91,1,92],[40,58,41],[90,1,91],[90,2,1],[89,2,90],[40,59,58],[88,2,89],[88,3,2],[87,3,88],[39,59,40],[39,60,59],[86,3,87],[86,4,3],[85,4,86],[39,61,60],[84,4,85],[38,61,39],[38,62,61],[84,5,4],[83,5,84],[82,5,83],[38,63,62],[37,63,38],[82,6,5],[81,6,82],[37,64,63],[80,6,81],[80,7,6],[37,65,64],[79,7,80],[36,65,37],[36,66,65],[78,7,79],[78,8,7],[36,67,66],[77,8,78],[76,8,77],[36,68,67],[35,68,36],[75,8,76],[75,9,8],[35,69,68],[74,9,75],[35,70,69],[73,9,74],[35,71,70],[72,9,73],[35,72,71],[35,9,72],[35,10,9],[34,10,35],[34,11,10],[33,11,34],[33,12,11],[32,12,33],[32,13,12],[32,14,13],[31,14,32],[31,15,14],[30,15,31],[30,16,15],[29,16,30],[29,17,16],[29,18,17],[28,18,29],[28,19,18],[27,19,28],[27,20,19],[26,20,27],[26,21,20],[26,22,21],[25,22,26],[25,23,22],[24,23,25]]},{"color":"red","vertices":[[0.426962,0.0847724],[0.5540992,0.0847724],[0.5454971,0.0424781],[0.4625285,0.0424781],[0.4529686,-0.007604],[0.5353045,-0.007604],[0.5273125,-0.0469332],[0.3989699,-0.0469332],[0.426962,0.0847724]],"faces":[[7,3,8],[3,1,8],[3,2,1],[7,4,3],[7,5,4],[7,6,5]]},{"color":"red","vertices":[[-0.2521452,-0.1255241],[-0.1395666,0.5],[-0.0982936,0.5],[0.0157353,-0.041278],[0.042257,0.0830673],[0.0956005,0.0830673],[0.0584786,-0.1225939],[-0.0346525,-0.1225939],[-0.1159781,0.2471893],[-0.1855358,-0.1255241],[-0.2521452,-0.1255241]],"faces":[[10,2,1],[10,8,2],[8,3,2],[10,9,8],[7,3,8],[3,5,4],[3,6,5],[7,6,3]]},{"color":"red","vertices":[[-0.37942,0.0345227],[-0.3787653,0.053465],[-0.3768297,0.0720646],[-0.3736553,0.0902803],[-0.3692843,0.108071],[-0.3637592,0.1253954],[-0.357122,0.1422124],[-0.3494151,0.1584807],[-0.3406808,0.1741592],[-0.3309613,0.1892066],[-0.3202988,0.2035818],[-0.3087357,0.2172435],[-0.2963142,0.2301507],[-0.2830766,0.2422619],[-0.2690651,0.2535362],[-0.254322,0.2639322],[-0.2388895,0.2734088],[-0.22281,0.2819248],[-0.2061257,0.289439],[-0.1888788,0.2959103],[-0.1711117,0.3012973],[-0.1528666,0.3055589],[-0.1341856,0.3086539],[-0.1151112,0.3105411],[-0.0956855,0.3111795],[-0.0803786,0.3107837],[-0.0652833,0.3096096],[-0.0504202,0.3076773],[-0.0358097,0.3050068],[-0.0214726,0.3016182],[-0.0074293,0.2975316],[0.0062996,0.292767],[0.0196934,0.2873444],[0.0327316,0.2812839],[0.0453937,0.2746057],[0.057659,0.2673297],[0.069507,0.2594759],[0.0809171,0.2510645],[0.0918687,0.2421156],[0.1023413,0.2326491],[0.1123143,0.2226852],[0.121767,0.2122439],[0.130679,0.2013452],[0.1390296,0.1900092],[0.1467983,0.178256],[0.1539645,0.1661056],[0.1605075,0.1535781],[0.166407,0.1406935],[0.1716423,0.1274717],[0.1713376,0.1274717],[0.1704583,0.1274717],[0.1690568,0.1274717],[0.1671851,0.1274717],[0.1648955,0.1274717],[0.1622403,0.1274717],[0.1592717,0.1274717],[0.1560419,0.1274717],[0.1526032,0.1274717],[0.1490079,0.1274717],[0.145308,0.1274717],[0.1415559,0.1274717],[0.1378038,0.1274717],[0.1341039,0.1274717],[0.1305085,0.1274717],[0.1270698,0.1274717],[0.1238401,0.1274717],[0.1208715,0.1274717],[0.1182163,0.1274717],[0.1159267,0.1274717],[0.114055,0.1274717],[0.1126535,0.1274717],[0.1117742,0.1274717],[0.1114695,0.1274717],[0.1067452,0.1370743],[0.1015808,0.1464162],[0.0959898,0.1554844],[0.0899855,0.1642656],[0.0835812,0.1727467],[0.0767904,0.1809146],[0.0696262,0.188756],[0.0621021,0.1962579],[0.0542314,0.203407],[0.0460274,0.2101902],[0.0375036,0.2165944],[0.0286732,0.2226064],[0.0195496,0.228213],[0.0101461,0.2334012],[0.0004761,0.2381576],[-0.0094471,0.2424693],[-0.0196101,0.2463229],[-0.0299996,0.2497054],[-0.0406023,0.2526036],[-0.0514048,0.2550044],[-0.0623937,0.2568946],[-0.0735557,0.258261],[-0.0848776,0.2590905],[-0.0963457,0.2593697],[-0.1119815,0.2588495],[-0.1273349,0.257311],[-0.1423716,0.254788],[-0.1570576,0.2513139],[-0.1713589,0.2469224],[-0.1852415,0.241647],[-0.1986713,0.2355214],[-0.2116144,0.2285791],[-0.2240367,0.2208537],[-0.2359042,0.2123788],[-0.2471827,0.2031879],[-0.2578385,0.1933147],[-0.2678373,0.1827927],[-0.2771451,0.1716556],[-0.285728,0.1599369],[-0.2935519,0.1476701],[-0.3005828,0.134889],[-0.3067866,0.1216269],[-0.3121294,0.1079176],[-0.316577,0.0937947],[-0.3200956,0.0792916],[-0.3226509,0.064442],[-0.3242091,0.0492795],[-0.3247361,0.0338377],[-0.3242091,0.0183915],[-0.3226509,0.0032248],[-0.3200955,-0.0116289],[-0.3165769,-0.0261359],[-0.3121292,-0.0402627],[-0.3067863,-0.0539757],[-0.3005824,-0.0672413],[-0.2935514,-0.0800259],[-0.2857274,-0.0922959],[-0.2771444,-0.1040177],[-0.2678364,-0.1151578],[-0.2578376,-0.1256825],[-0.2471818,-0.1355582],[-0.2359031,-0.1447515],[-0.2240356,-0.1532285],[-0.2116133,-0.1609559],[-0.1986702,-0.1679],[-0.1852404,-0.1740271],[-0.1713579,-0.1793038],[-0.1570567,-0.1836964],[-0.1423708,-0.1871714],[-0.1273343,-0.1896951],[-0.1119812,-0.1912339],[-0.0963457,-0.1917544],[-0.0864287,-0.1915454],[-0.0766199,-0.1909241],[-0.0669277,-0.1898991],[-0.0573609,-0.1884788],[-0.0479279,-0.1866718],[-0.0386374,-0.1844865],[-0.029498,-0.1819316],[-0.0205182,-0.1790154],[-0.0117065,-0.1757466],[-0.0030718,-0.1721336],[0.0053777,-0.1681849],[0.0136331,-0.1639091],[0.021686,-0.1593147],[0.0295277,-0.1544102],[0.0371497,-0.1492041],[0.0445433,-0.1437049],[0.0517001,-0.1379212],[0.0586113,-0.1318614],[0.0652685,-0.1255341],[0.071663,-0.1189478],[0.0777862,-0.112111],[0.0836296,-0.1050321],[0.0891846,-0.0977198],[0.0944427,-0.0901826],[0.0947629,-0.0901826],[0.0956868,-0.0901826],[0.0971595,-0.0901826],[0.0991262,-0.0901826],[0.1015319,-0.0901826],[0.1043218,-0.0901826],[0.107441,-0.0901826],[0.1108347,-0.0901826],[0.1144479,-0.0901826],[0.1182257,-0.0901826],[0.1221133,-0.0901826],[0.1260558,-0.0901826],[0.1299982,-0.0901826],[0.1338858,-0.0901826],[0.1376637,-0.0901826],[0.1412769,-0.0901826],[0.1446705,-0.0901826],[0.1477897,-0.0901826],[0.1505796,-0.0901826],[0.1529853,-0.0901826],[0.154952,-0.0901826],[0.1564247,-0.0901826],[0.1573486,-0.0901826],[0.1576688,-0.0901826],[0.1515701,-0.1013005],[0.1449745,-0.1121088],[0.1378969,-0.1225928],[0.1303521,-0.132738],[0.1223551,-0.1425299],[0.1139207,-0.151954],[0.105064,-0.1609958],[0.0957998,-0.1696407],[0.0861429,-0.1778741],[0.0761084,-0.1856817],[0.0657111,-0.1930488],[0.0549659,-0.199961],[0.0438877,-0.2064036],[0.0324915,-0.2123622],[0.0207921,-0.2178223],[0.0088044,-0.2227693],[-0.0034566,-0.2271887],[-0.0159761,-0.2310659],[-0.028739,-0.2343866],[-0.0417307,-0.237136],[-0.0549361,-0.2392998],[-0.0683402,-0.2408633],[-0.0819283,-0.241812],[-0.0956855,-0.2421315],[-0.1151111,-0.2414939],[-0.1341855,-0.2396072],[-0.1528665,-0.2365126],[-0.1711116,-0.2322514],[-0.1888787,-0.2268647],[-0.2061256,-0.2203937],[-0.2228099,-0.2128797],[-0.2388894,-0.2043638],[-0.2543219,-0.1948873],[-0.269065,-0.1844913],[-0.2830765,-0.1732171],[-0.2963141,-0.1611058],[-0.3087356,-0.1481987],[-0.3202988,-0.1345369],[-0.3309612,-0.1201617],[-0.3406807,-0.1051141],[-0.3494151,-0.0894356],[-0.3571219,-0.0731672],[-0.3637591,-0.0563502],[-0.3692843,-0.0390257],[-0.3736552,-0.0212349],[-0.3768296,-0.0030191],[-0.3787653,0.0155805]],"faces":[[23,25,24],[23,26,25],[22,26,23],[22,27,26],[21,27,22],[21,28,27],[20,28,21],[20,29,28],[20,30,29],[19,30,20],[19,31,30],[18,31,19],[18,32,31],[17,32,18],[17,33,32],[16,33,17],[16,34,33],[16,35,34],[15,35,16],[15,36,35],[14,97,15],[97,96,15],[96,36,15],[96,95,36],[95,37,36],[94,37,95],[14,98,97],[93,37,94],[14,99,98],[92,37,93],[91,37,92],[14,100,99],[13,100,14],[90,37,91],[13,101,100],[90,38,37],[89,38,90],[13,102,101],[88,38,89],[87,38,88],[12,102,13],[87,39,38],[12,103,102],[86,39,87],[12,104,103],[85,39,86],[85,40,39],[11,104,12],[11,105,104],[84,40,85],[84,41,40],[83,41,84],[11,106,105],[10,106,11],[82,41,83],[10,107,106],[82,42,41],[81,42,82],[9,107,10],[80,42,81],[9,108,107],[80,43,42],[79,43,80],[9,109,108],[79,44,43],[8,109,9],[78,44,79],[8,110,109],[77,44,78],[77,45,44],[7,110,8],[76,45,77],[7,111,110],[76,46,45],[75,46,76],[7,112,111],[6,112,7],[74,46,75],[74,47,46],[6,113,112],[73,47,74],[5,113,6],[73,48,47],[72,48,73],[5,114,113],[71,48,72],[70,48,71],[69,48,70],[68,48,69],[67,48,68],[66,48,67],[65,48,66],[64,48,65],[63,48,64],[62,48,63],[61,48,62],[60,48,61],[59,48,60],[58,48,59],[57,48,58],[56,48,57],[55,48,56],[54,48,55],[53,48,54],[52,48,53],[51,48,52],[50,48,51],[49,48,50],[4,114,5],[4,115,114],[3,115,4],[3,116,115],[3,117,116],[2,117,3],[2,118,117],[1,118,2],[1,119,118],[0,119,1],[0,120,119],[239,120,0],[239,121,120],[239,122,121],[238,122,239],[238,123,122],[237,123,238],[237,124,123],[236,124,237],[236,125,124],[235,125,236],[235,126,125],[235,127,126],[234,127,235],[234,128,127],[233,128,234],[233,129,128],[232,129,233],[167,169,168],[167,170,169],[167,171,170],[167,172,171],[167,173,172],[167,174,173],[167,175,174],[167,176,175],[167,177,176],[167,178,177],[167,179,178],[167,180,179],[167,181,180],[167,182,181],[167,183,182],[167,184,183],[167,185,184],[167,186,185],[167,187,186],[167,188,187],[167,189,188],[167,190,189],[167,191,190],[167,192,191],[167,193,192],[232,130,129],[166,193,167],[166,194,193],[232,131,130],[165,194,166],[231,131,232],[165,195,194],[164,195,165],[231,132,131],[163,195,164],[230,132,231],[163,196,195],[162,196,163],[230,133,132],[161,196,162],[161,197,196],[229,133,230],[229,134,133],[160,197,161],[160,198,197],[159,198,160],[229,135,134],[228,135,229],[158,198,159],[158,199,198],[228,136,135],[157,199,158],[156,199,157],[228,137,136],[156,200,199],[227,137,228],[155,200,156],[227,138,137],[154,200,155],[154,201,200],[153,201,154],[226,138,227],[226,139,138],[152,201,153],[152,202,201],[151,202,152],[226,140,139],[150,202,151],[226,141,140],[149,202,150],[225,141,226],[149,203,202],[148,203,149],[225,142,141],[147,203,148],[225,143,142],[146,203,147],[145,203,146],[225,144,143],[144,203,145],[225,203,144],[225,204,203],[224,204,225],[224,205,204],[223,205,224],[223,206,205],[223,207,206],[222,207,223],[222,208,207],[221,208,222],[221,209,208],[220,209,221],[220,210,209],[220,211,210],[219,211,220],[219,212,211],[218,212,219],[218,213,212],[218,214,213],[217,214,218],[217,215,214],[216,215,217]]},{"color":"red","vertices":[[0.2728428,0.0847724],[0.407532,0.0847724],[0.3807028,-0.0469332],[0.2448308,-0.0469332],[0.3084269,0.0424781],[0.3575794,0.0424781],[0.348017,-0.007604],[0.298847,-0.007604]],"faces":[[3,4,0],[4,1,0],[4,5,1],[5,2,1],[3,7,4],[6,2,5],[3,6,7],[3,2,6]]},{"color":"red","vertices":[[0.1168635,0.0847724],[0.251555,0.0847724],[0.2247258,-0.0469332],[0.0888788,-0.0469332],[0.1524325,0.0424781],[0.2016024,0.0424781],[0.1920374,-0.007604],[0.14287,-0.007604]],"faces":[[3,4,0],[4,1,0],[4,5,1],[5,2,1],[3,7,4],[6,2,5],[3,6,7],[3,2,6]]}]}}'), u2 = {
  shapes: d2
}, m2 = { drill_floor_opening_m: [5.5, 5], platform_thickness_m: 0.18 }, p2 = { service_door_center_offsets_m: [-5.5, 6.5], service_door_width_m: 1.2, service_door_height_m: 2.1 }, f2 = { surface_offset_m: 0.03 }, h2 = {
  derrick: m2,
  accommodation: p2,
  helideck: f2
}, g2 = K1, f0 = t2, X = r2, w0 = _2, D2 = u2, _0 = h2;
function b2(e, t, a, n = 4) {
  const i = [];
  for (const [o, l, c] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    const r = o * (e / 2 - a), u = l * (t / 2 - a);
    for (let s = 0; s <= n; s++) {
      const _ = (c + s * 90 / n) * Math.PI / 180;
      i.push([r + a * Math.cos(_), u + a * Math.sin(_)]);
    }
  }
  return i;
}
function e0(e, t, a) {
  const n = e / 2, i = t / 2, o = Math.max(0, Math.min(a, n - 1e-4, i - 1e-4));
  return [[n, i - o], [n - o, i], [-n + o, i], [-n, i - o], [-n, -i + o], [-n + o, -i], [n - o, -i], [n, -i + o]];
}
function y2(e, t, a = 0) {
  const n = t("pontoon_length"), i = t("pontoon_end_transition"), o = Math.max(0, Math.min(1, (Math.abs(e) - (n / 2 - i)) / i)), l = o * o * (3 - 2 * o), c = t("pontoon_width") * (1 - t("pontoon_end_width_reduction") * l), r = t("pontoon_end_bottom_rise") * l, u = t("pontoon_depth") - r, s = Math.min(t("pontoon_midbody_radius"), u * 0.45);
  return b2(c, u, s).map(([m, d]) => [e, m + a, d + u / 2 + r - t("operating_draft")]);
}
const v2 = {
  hull_red: { color: "#B82014", metallic: 0, roughness: 0.46, group: "steel_trim" },
  waterline_orange: { color: "#E27623", metallic: 0, roughness: 0.5 },
  derrick_red: { color: "#B71E18", metallic: 0, roughness: 0.37, group: "steel_trim" },
  white: { color: "#DCE0DD", metallic: 0, roughness: 0.5 },
  cream: { color: "#D7CFB9", metallic: 0, roughness: 0.54 },
  safety_yellow: { color: "#EAB728", metallic: 0, roughness: 0.42 },
  deck_green: { color: "#2E6A4C", metallic: 0, roughness: 0.78 },
  steel: { color: "#8C999A", metallic: 0.8, roughness: 0.54, group: "equipment_trim" },
  dark_steel: { color: "#4B5154", metallic: 0.1, roughness: 0.49 },
  black: { color: "#11171B", metallic: 0.05, roughness: 0.6 },
  rubber: { color: "#1C2021", metallic: 0, roughness: 0.82 },
  lifeboat_orange: { color: "#ED551C", metallic: 0, roughness: 0.34 },
  glass: { color: "#284957", metallic: 0, roughness: 0.18 },
  pipe_blue: { color: "#1F587A", metallic: 0.15, roughness: 0.43 },
  marking_white: { color: "#F2F0E6", metallic: 0, roughness: 0.48 },
  nav_red: { color: "#FF2117", metallic: 0, roughness: 0.24, emission: 1.6 },
  nav_green: { color: "#27D34B", metallic: 0, roughness: 0.24, emission: 1.6 },
  worklight: { color: "#FFF1B0", metallic: 0, roughness: 0.25, emission: 4 },
  nameplate: { color: "#F8F7EF", metallic: 0, roughness: 0.42, group: "nameplate" },
  cnooc_blue: { color: "#005CA5", metallic: 0, roughness: 0.72 },
  cnooc_red: { color: "#F8192F", metallic: 0, roughness: 0.72 }
}, J = 9812026;
function n0(e, t, a) {
  let n = Math.imul(e, 374761393) + Math.imul(t, 668265263) + Math.imul(a, 1274126177) >>> 0;
  return n ^= n >>> 13, n = Math.imul(n, 1274126177) >>> 0, n ^= n >>> 16, n / 4294967296;
}
function c0(e, t, a) {
  const n = Math.floor(e), i = Math.floor(t), o = e - n, l = t - i, c = o * o * (3 - 2 * o), r = l * l * (3 - 2 * l), u = n0(n, i, a), s = n0(n + 1, i, a), _ = n0(n, i + 1, a), m = n0(n + 1, i + 1, a);
  return u + (s - u) * c + (_ - u) * r + (u - s - _ + m) * c * r;
}
function r0(e, t, a, n, i) {
  const o = e / a, l = t / n, c = 0.55 * Math.sin((o * 23 + l * 3) * B + i * 17e-4), r = 0.3 * Math.sin((o * 5 - l * 31) * B + i * 9e-4), u = 0.15 * (c0(e / 64, t / 64, i) - 0.5) * 2;
  return (c + r + u) / 1.9;
}
function y0(e, t, a) {
  const n = (t + Math.floor(e / 96) * 7) % 173;
  return n !== 0 && n !== 1 || n0(Math.floor(e / 48), Math.floor(t / 173), a + 31) < 0.72 ? 0 : n0(Math.floor(e / 19), t, a + 37) > 0.5 ? 0.025 : -0.025;
}
function u0(e, t, a) {
  const n = new R.DataTexture(e, t, t, R.RGBAFormat, R.UnsignedByteType);
  return n.wrapS = n.wrapT = R.RepeatWrapping, n.magFilter = R.LinearFilter, n.minFilter = R.LinearMipmapLinearFilter, n.generateMipmaps = !0, n.anisotropy = 8, n.colorSpace = a ? R.SRGBColorSpace : R.NoColorSpace, n.needsUpdate = !0, n;
}
function v0(e, t) {
  const a = 2048 / t, n = new Uint8Array(t * t * 4), i = new Uint8Array(t * t * 4), o = new Uint8Array(t * t * 4), l = e === "steel_trim";
  for (let c = 0; c < t; c++) {
    const r = c / t;
    for (let u = 0; u < t; u++) {
      const s = u / t, _ = u * a, m = c * a, d = (c * t + u) * 4;
      if (l) {
        const h = 1 + 0.045 * r0(_, m, 2048, 2048, J) + y0(Math.round(_), Math.round(m), J);
        n[d] = Math.min(255, Math.max(0, Math.round(184 * h))), n[d + 1] = Math.min(255, Math.max(0, Math.round(32 * h))), n[d + 2] = Math.min(255, Math.max(0, Math.round(20 * h))), n[d + 3] = 255;
        const p = (s * 23 + r * 3) * B + J * 17e-4, b = (s * 5 - r * 31) * B + J * 9e-4, g = 0.045 * (0.55 * 23 * Math.cos(p) + 0.3 * 5 * Math.cos(b)), D = 0.045 * (0.55 * 3 * Math.cos(p) - 0.3 * 31 * Math.cos(b));
        let f = -g * 0.06, y = -D * 0.06, S = 1;
        const x = Math.hypot(f, y, S);
        f /= x, y /= x, S /= x, i[d] = Math.round((f * 0.5 + 0.5) * 255), i[d + 1] = Math.round((y * 0.5 + 0.5) * 255), i[d + 2] = Math.round((S * 0.5 + 0.5) * 255), i[d + 3] = 255;
        const O = 0.52 + 0.12 * (r0(_, m, 2048, 2048, J + 91) + 1) * 0.5, P = 0.965 + 0.025 * c0(_ / 80, m / 80, J + 93);
        o[d] = Math.round(P * 255), o[d + 1] = Math.round(O * 255), o[d + 2] = 0, o[d + 3] = 255;
      } else {
        const h = 1 + 0.055 * r0(_ / 2, m / 2, 1024, 1024, J + 211) + y0(Math.round(_ / 2), Math.round(m / 2), J + 223);
        n[d] = Math.min(255, Math.max(0, Math.round(140 * h))), n[d + 1] = Math.min(255, Math.max(0, Math.round(153 * h))), n[d + 2] = Math.min(255, Math.max(0, Math.round(154 * h))), n[d + 3] = 255;
        const p = (s * 37 + r * 9) * B + J * 31e-4, b = (s * 11 - r * 29) * B + J * 13e-4, g = 0.035 * (0.6 * 37 * Math.cos(p) + 0.4 * 11 * Math.cos(b)), D = 0.035 * (0.6 * 9 * Math.cos(p) - 0.4 * 29 * Math.cos(b));
        let f = -g * 0.045, y = -D * 0.045, S = 1;
        const x = Math.hypot(f, y, S);
        f /= x, y /= x, S /= x, i[d] = Math.round((f * 0.5 + 0.5) * 255), i[d + 1] = Math.round((y * 0.5 + 0.5) * 255), i[d + 2] = Math.round((S * 0.5 + 0.5) * 255), i[d + 3] = 255;
        const O = 0.34 + 0.22 * (r0(_ / 2, m / 2, 1024, 1024, J + 291) + 1) * 0.5, P = 0.94 + 0.045 * c0(_ / 112, m / 112, J + 293), $ = 0.82 + 0.08 * c0(_ / 96, m / 96, J + 297);
        o[d] = Math.round(P * 255), o[d + 1] = Math.round(O * 255), o[d + 2] = Math.round($ * 255), o[d + 3] = 255;
      }
    }
  }
  return {
    map: u0(n, t, !0),
    normalMap: u0(i, t, !1),
    ormMap: u0(o, t, !1),
    normalScale: l ? 0.35 : 0.28
  };
}
function E2(e = 512) {
  const t = v0("steel_trim", e), a = v0("equipment_trim", e), n = N0(1024, 256, (o, l, c) => {
    o.fillStyle = "#f8f7ef", o.fillRect(0, 0, l, c), o.strokeStyle = "#6a6c69", o.lineWidth = 3, o.beginPath(), o.roundRect(36, 18, l - 72, c - 36, 8), o.stroke(), o.fillStyle = "#0c0d0d", o.textAlign = "center", o.textBaseline = "middle";
    const r = '"Hiragino Sans GB","STHeiti","PingFang SC","Arial Unicode MS",sans-serif';
    o.font = `600 84px ${r}`, o.fillText("海洋石油981", l / 2, 84), o.font = `500 31px ${r}`, o.fillText("HAI YANG SHI YOU 981", l / 2, 178);
  }, { clamp: !0 }), i = {};
  for (const [o, l] of Object.entries(v2)) {
    const c = I0({
      name: o,
      hex: l.color,
      metalness: l.metallic,
      roughness: l.roughness,
      emissiveIntensity: l.emission ?? 0,
      backfaceCull: !1
    });
    if (l.group === "steel_trim" || l.group === "equipment_trim") {
      const r = l.group === "steel_trim" ? t : a;
      c.map = r.map, c.normalMap = r.normalMap, c.normalScale.set(r.normalScale, r.normalScale), c.roughnessMap = r.ormMap, c.metalnessMap = r.ormMap, c.aoMap = r.ormMap, c.color.setRGB(1, 1, 1), c.roughness = 1, c.metalness = 1, c.needsUpdate = !0;
    } else l.group === "nameplate" && n && (c.map = n, c.color.setRGB(1, 1, 1), c.needsUpdate = !0);
    i[o] = c;
  }
  return i;
}
class S2 {
  constructor(t, a = "high") {
    this.tier = a, this.lod = a === "high" ? "0" : a === "medium" ? "1" : "2", this.mats = E2(a === "high" ? 512 : a === "medium" ? 256 : 128), h0(this.mats.deck_green, g0(981, 128, 0.78, !0)), h0(this.mats.cream, g0(197, 128, 0.67)), this.root = this.empty("DrillingHysy981Root", void 0, [0, 0, 0], t), this.fixed = this.empty("Fixed", void 0, [0, 0, 0], this.root), this.dynamic = this.empty("Dynamic", void 0, [0, 0, 0], this.root), this.empty("Lights", void 0, [0, 0, 0], this.root), this.empty("Collision", void 0, [0, 0, 0], this.root), this.interaction = this.empty("Interaction", void 0, [0, 0, 0], this.root), this.empty("LOD", void 0, [0, 0, 0], this.root);
  }
  mats;
  root;
  fixed;
  dynamic;
  interaction;
  nodes = /* @__PURE__ */ new Map();
  componentParents = /* @__PURE__ */ new Map();
  batches = /* @__PURE__ */ new Map();
  lod;
  p(t) {
    return Number(g2[t].value);
  }
  get deck() {
    return this.p("main_deck_baseline") - this.p("operating_draft");
  }
  get floor() {
    return this.deck + this.p("drill_floor_above_main");
  }
  n(t) {
    const a = X.lod[this.lod].radial_error_m, n = Math.ceil(Math.PI / Math.acos(Math.max(-1, Math.min(1, 1 - a / Math.max(t, a)))));
    return Math.min(64, Math.max(X.lod[this.lod].min_segments, n));
  }
  resolveParent(t) {
    return t ? typeof t != "string" ? t : this.nodes.get(t) ?? this.fixed : this.fixed;
  }
  empty(t, a, n = [0, 0, 0], i, o) {
    const l = new R.Group();
    return l.name = t, l.position.set(n[0], n[1], n[2]), o && (l.rotation.order = "XYZ", l.rotation.set(o[0], o[1], o[2])), this.resolveParent(i).add(l), this.nodes.set(t, l), a && (l.userData.componentId = a), l;
  }
  componentParent(t) {
    let a = this.componentParents.get(t);
    return a || (a = this.empty(`Component.${t}`, t, [0, 0, 0], this.fixed), this.componentParents.set(t, a)), a;
  }
  anchor(t, a, n, i = "Interaction") {
    const o = this.empty(a, t, n, i);
    return o.userData.anchorId = a, o;
  }
  add(t, a, n, i, o, l, c = !1, r) {
    const u = l ? this.resolveParent(l) : this.componentParent(t), s = !l && /\.(?:cage|rung|CoolingFin|LouverFin|PanelHandle|CableTray|cover_bolt)\b/i.test(a) ? 2 : !l && /(?:PlatformRail|WalkwayStripe|SafetyCabinet|\.FireCabinetPlate|Derrick\.Ladder)\b/i.test(a) ? 1 : 0;
    if (s > X.lod[this.lod].detail_level) return;
    const _ = `${t}::${o}::${u.name}::${s}`;
    let m = this.batches.get(_);
    m || (m = { cid: t, mat: o, detail: s, parent: u, b: { v: [], f: [], s: [], uv: [] } }, this.batches.set(_, m));
    const { b: d } = m, h = d.v.length;
    for (const p of n) d.v.push([p[0], p[1], p[2]]);
    for (const p of i) d.f.push(p.map((b) => b + h));
    if (Array.isArray(c))
      for (const p of c) d.s.push(p);
    else
      for (let p = 0; p < i.length; p++) d.s.push(c);
    if (r)
      for (const p of r) d.uv.push(p);
    else
      for (let p = 0; p < i.length; p++) d.uv.push(null);
  }
  mesh(t, a, n, i, o, l, c = !1, r) {
    const u = Array.isArray(o) ? o : [o], s = D0(n, i, {
      smooth: c,
      matIndices: r,
      surfaceTileM: [8, 8]
    }), _ = u.map((h) => this.mats[h] ?? this.mats.steel), m = new R.Mesh(s, _.length === 1 ? _[0] : _);
    return m.name = a, m.castShadow = !0, m.receiveShadow = !0, (l ? this.resolveParent(l) : this.componentParent(t)).add(m), m;
  }
  box(t, a, n, i, o, l, c) {
    const r = Math.min(i[0], i[1], i[2]), u = r > (this.lod === "0" ? 0.14 : this.lod === "1" ? 0.45 : 1.4) ? Math.min(0.035, r * 0.16) : 0, { verts: s, faces: _ } = M0(n, i, u, c);
    this.add(t, a, s, _, o, l, !1);
  }
  rod(t, a, n, i, o, l, c, r, u) {
    const s = o < 0.055 ? this.tier === "low" ? 3 : 4 : Math.min(r ?? this.n(o), this.tier === "low" ? 12 : 64), _ = u ?? o, { verts: m, faces: d } = R0(n, i, o, _, s);
    if (!m.length) return;
    const h = [!1, !1, ...Array.from({ length: s }, () => !0)];
    this.add(t, a, m, d, l, c, h);
  }
  sphere(t, a, n, i, o, l, c) {
    const r = c ?? Math.max(12, this.n(Math.max(...i))), u = Math.max(4, Math.floor(r / 2)), s = [[n[0], n[1], n[2] + i[2]]];
    for (let d = 1; d < u; d++) {
      const h = Math.PI * d / u;
      for (let p = 0; p < r; p++) {
        const b = B * p / r;
        s.push([
          n[0] + i[0] * Math.sin(h) * Math.cos(b),
          n[1] + i[1] * Math.sin(h) * Math.sin(b),
          n[2] + i[2] * Math.cos(h)
        ]);
      }
    }
    const _ = s.length;
    s.push([n[0], n[1], n[2] - i[2]]);
    const m = [];
    for (let d = 0; d < r; d++) m.push([0, 1 + d, 1 + (d + 1) % r]);
    for (let d = 0; d < u - 2; d++)
      for (let h = 0; h < r; h++) {
        const p = 1 + d * r + h, b = 1 + d * r + (h + 1) % r;
        m.push([p, p + r, b + r, b]);
      }
    for (let d = 0; d < r; d++) m.push([_, 1 + (u - 2) * r + (d + 1) % r, 1 + (u - 2) * r + d]);
    this.add(t, a, s, m, o, l, !0);
  }
  rail(t, a, n, i = "safety_yellow", o, l, c) {
    const r = l ?? X.detail.railing_height_m, u = c ?? X.detail.railing_post_pitch_m, s = X.detail.railing_radius_m;
    for (let _ = 0; _ < n.length - 1; _++) {
      const m = new R.Vector3(...n[_]), d = new R.Vector3(...n[_ + 1]), h = d.clone().sub(m), p = Math.max(1, Math.ceil(h.length() / u));
      for (let D = 0; D <= p; D++) {
        if (_ > 0 && D === 0) continue;
        const f = m.clone().lerp(d, D / p);
        this.rod(t, `${a}.post.${_}.${D}`, [f.x, f.y, f.z], [f.x, f.y, f.z + r], s, i, o, 6);
      }
      for (const D of [0.5 * r, r])
        this.rod(t, `${a}.rail.${_}.${D}`, [m.x, m.y, m.z + D], [d.x, d.y, d.z + D], s * 0.85, i, o, 6);
      const b = m.clone().add(d).multiplyScalar(0.5), g = O0([1, 0, 0], h.clone().normalize());
      this.box(t, `${a}.toe.${_}`, [b.x, b.y, b.z + 0.09], [h.length(), 0.04, 0.18], i, o, g);
    }
  }
  ladder(t, a, n, i, o = 0.65, l = [1, 0, 0], c, r = !1) {
    const u = new R.Vector3(...n), s = new R.Vector3(...i), _ = s.clone().sub(u), m = _.clone().normalize(), d = new R.Vector3(...l).normalize(), h = new R.Vector3().crossVectors(m, d).normalize();
    for (const b of [-1, 1]) {
      const g = h.clone().multiplyScalar(o * b / 2), D = u.clone().add(g), f = s.clone().add(g);
      this.rod(t, `${a}.side.${b}`, [D.x, D.y, D.z], [f.x, f.y, f.z], 0.045, "safety_yellow", c, 6);
    }
    const p = Math.max(2, Math.ceil(_.length() / 0.32));
    for (let b = 0; b <= p; b++) {
      const g = u.clone().lerp(s, b / p), D = g.clone().addScaledVector(h, -o / 2), f = g.clone().addScaledVector(h, o / 2);
      this.rod(t, `${a}.rung.${b}`, [D.x, D.y, D.z], [f.x, f.y, f.z], 0.035, "steel", c, 6);
    }
    if (r) {
      const b = Math.ceil(_.length());
      for (let g = 2; g < b; g++) {
        const D = u.clone().addScaledVector(m, g);
        let f = null;
        for (let y = 0; y < 9; y++) {
          const S = -Math.PI / 2 + y * Math.PI / 8, x = D.clone().addScaledVector(d, 0.55 * Math.cos(S)).addScaledVector(h, 0.55 * Math.sin(S));
          f && this.rod(t, `${a}.cage.${g}.${y}`, [f.x, f.y, f.z], [x.x, x.y, x.z], 0.028, "steel", c, 5), f = x;
        }
      }
    }
  }
  stairs(t, a, n, i, o = 1.25, l) {
    const c = new R.Vector3(...n), r = new R.Vector3(...i), u = r.clone().sub(c), s = new R.Vector3(u.x, u.y, 0).normalize(), _ = new R.Vector3(-s.y, s.x, 0), m = Math.max(2, Math.ceil(Math.abs(u.z) / 0.22)), d = Math.hypot(u.x, u.y), h = new R.Matrix3().set(s.x, _.x, 0, s.y, _.y, 0, 0, 0, 1);
    for (let p = 0; p < m; p++) {
      const b = c.clone().addScaledVector(u, (p + 0.5) / m);
      this.box(t, `${a}.tread.${p}`, [b.x, b.y, b.z], [d / m + 0.03, o, 0.07], "steel", l, h);
    }
    for (const p of [-1, 1]) {
      const b = c.clone().addScaledVector(_, p * (o / 2 - 0.06)), g = r.clone().addScaledVector(_, p * (o / 2 - 0.06));
      this.rod(t, `${a}.stringer.${p}`, [b.x, b.y, b.z], [g.x, g.y, g.z], 0.11, "dark_steel", l, 4), this.rail(t, `${a}.guard.${p}`, [[b.x, b.y, b.z], [g.x, g.y, g.z]], "safety_yellow", l, void 0, 1.5);
    }
  }
  plate(t, a, n, i, o, l, c) {
    const r = n.length, u = [
      ...n.map(([_, m]) => [_, m, i - o]),
      ...n.map(([_, m]) => [_, m, i])
    ], s = [
      Array.from({ length: r }, (_, m) => r - 1 - m),
      Array.from({ length: r }, (_, m) => r + m)
    ];
    for (let _ = 0; _ < r; _++) s.push([_, (_ + 1) % r, (_ + 1) % r + r, _ + r]);
    this.add(t, a, u, s, l, c, !1);
  }
  label(t, a, n, i, o = [0, -1, 0], l = "nameplate", c) {
    const r = new R.Vector3(...o).normalize(), u = new R.Vector3(0, 0, 1), s = new R.Vector3().crossVectors(u, r).normalize(), [_, m] = i, d = new R.Vector3(...n), h = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, b]) => {
      const g = d.clone().addScaledVector(s, p * _ / 2).addScaledVector(u, b * m / 2);
      return [g.x, g.y, g.z];
    });
    this.add(t, a, h, [[0, 1, 2, 3]], l, c, !1, [[[0, 0], [1, 0], [1, 1], [0, 1]]]);
  }
  flush() {
    for (const t of this.batches.values()) {
      const { cid: a, mat: n, parent: i, b: o } = t;
      if (!o.v.length) continue;
      const l = D0(o.v, o.f, {
        smooth: o.s,
        uvs: o.uv,
        surfaceTileM: [8, 8]
      }), c = new R.Mesh(l, this.mats[n] ?? this.mats.steel);
      c.name = `Render.${a}.${n}.${i.name}`, t.detail && (c.userData.marineDetail = t.detail, c.name += ".detail" + t.detail), c.castShadow = !t.detail, c.receiveShadow = !0, i.add(c);
    }
    this.batches.clear();
  }
}
function i0(e, t, a, n, i, o, l, c = "black") {
  const r = D2.shapes[n];
  if (!r) return;
  const u = new R.Vector3(0, 0, 1), s = new R.Vector3(...l).normalize(), _ = new R.Vector3().crossVectors(u, s).normalize(), m = new R.Vector3(...i), d = Math.min(o[0] / r.aspect, o[1]), h = { ink: c, blue: "cnooc_blue", red: "cnooc_red" }, p = new R.Vector3(), b = new R.Vector3(), g = new R.Vector3();
  for (let D = 0; D < r.parts.length; D++) {
    const f = r.parts[D], y = f.color === "red" ? 0.012 : 0, S = f.vertices.map(([O, P]) => {
      const $ = m.clone().addScaledVector(s, y).addScaledVector(_, O * d).addScaledVector(u, P * d);
      return [$.x, $.y, $.z];
    }), x = f.faces.filter((O) => (p.set(S[O[1]][0] - S[O[0]][0], S[O[1]][1] - S[O[0]][1], S[O[1]][2] - S[O[0]][2]), b.set(S[O[2]][0] - S[O[0]][0], S[O[2]][1] - S[O[0]][1], S[O[2]][2] - S[O[0]][2]), g.crossVectors(p, b).length() * 0.5 > 1e-10));
    x.length && e.add(t, `${a}.${D}`, S, x, h[f.color] ?? c, void 0, !1);
  }
}
function E0(e, t, a, n, i = "hull_red", o, l = !1) {
  const c = n[0].length, r = [];
  for (const m of n) for (const d of m) r.push(d);
  const u = [Array.from({ length: c }, (m, d) => c - 1 - d)];
  for (let m = 0; m < n.length - 1; m++)
    for (let d = 0; d < c; d++) u.push([m * c + d, m * c + (d + 1) % c, (m + 1) * c + (d + 1) % c, (m + 1) * c + d]);
  u.push(Array.from({ length: c }, (m, d) => (n.length - 1) * c + d));
  const s = l ? !1 : [!1, ...Array.from({ length: u.length - 2 }, () => !0), !1], _ = o ? [i, ...o.extraMats] : i;
  return e.mesh(t, a, r, u, _, void 0, s, o?.indices);
}
function x2(e, t, a, n, i, o, l, c, r) {
  const u = n.length, s = [];
  for (const h of [o, l])
    for (const p of [n, i])
      for (const [b, g] of p) s.push([b, g, h]);
  const _ = [], m = [];
  for (let h = 0; h < u; h++) {
    const p = (h + 1) % u;
    _.push([h, p, p + 2 * u, h + 2 * u]), _.push([h + u, h + 3 * u, p + 3 * u, p + u]), _.push([h + 2 * u, p + 2 * u, p + 3 * u, h + 3 * u]), _.push([h, h + u, p + u, p]), m.push(0, 0, 1, 0);
  }
  const d = [c, r];
  return e.mesh(t, a, s, _, d, void 0, !1, m);
}
function A2(e) {
  const t = e.p("operating_draft"), a = -t, n = e.p("pontoon_length"), i = n / 2, o = e.p("pontoon_end_transition"), l = e.p("pontoon_center_spacing") / 2, c = e.p("column_longitudinal_spacing") / 2, r = a + e.p("pontoon_depth"), u = a + e.p("deck_underside_baseline"), [s, _] = X.detail.coating_band_baseline_m.map((D) => D - t), m = e.tier === "low" ? 4 : e.tier === "medium" ? 6 : 8, d = /* @__PURE__ */ new Set([-c, 0, c]);
  for (let D = 0; D <= m; D++)
    d.add(-i + o * D / m), d.add(i - o * D / m);
  const h = [...d].sort((D, f) => D - f);
  for (const [D, f] of [["port", 1], ["starboard", -1]]) {
    const y = `pontoon_${D}`, S = f * l, x = h.map((O) => y2(O, (P) => e.p(P), S));
    E0(e, y, `Hull.${y}`, x, "hull_red"), e.anchor(y, `Anchor.${y}.origin`, [0, S, a]);
    for (const O of [-1, 1]) {
      const P = S + O * (e.p("pontoon_width") / 2 + 0.035);
      for (let $ = 0, L = -42; L <= 42; L += 12, $++)
        e.box(y, `${y}.anode.${O}.${$}`, [L, P, a + 3.1], [1.4, 0.12, 0.55], "steel");
      e.rod(y, `${y}.longitudinal_seam.${O}`, [-i + o, P, a + 4.4], [i - o, P, a + 4.4], 0.025, "hull_red", void 0, 5);
    }
    for (const O of [-1, 1]) {
      const P = O * (i - 7.5);
      e.box(y, `${y}.inspection_cover.${O}`, [P, S, r + 0.06], [3.4, 4.8, 0.12], "hull_red"), e.box(y, `${y}.cover_inner.${O}`, [P, S, r + 0.14], [3, 4.4, 0.06], "dark_steel");
      for (const $ of [-1, 1])
        for (const L of [-1, 1])
          e.rod(y, `${y}.cover_bolt.${O}.${$}.${L}`, [P + $ * 1.3, S + L * 2, r + 0.15], [P + $ * 1.3, S + L * 2, r + 0.22], 0.06, "steel", void 0, 6);
    }
    for (const [O, P] of [["forward", 1], ["aft", -1]]) {
      const $ = `column_${D}_${O}`, L = P * c, F = r + e.p("column_transition_height"), v = [.../* @__PURE__ */ new Set([r, F, s, _, -0.65, 0, 0.55, u])].sort((w, I) => w - I), A = [];
      for (const w of v) {
        const I = Math.max(0, Math.min(1, (w - r) / (F - r))), C = e.p("column_base_width") + (e.p("column_width") - e.p("column_base_width")) * I, V = e0(e.p("column_base_length"), C, e.p("column_chamfer"));
        A.push(V.map(([E, M]) => [E + L, M + S, w]));
      }
      const T = [0];
      for (let w = 0; w < v.length - 1; w++) {
        const I = (v[w] + v[w + 1]) * 0.5, C = s < I && I < _ ? 1 : 0;
        for (let V = 0; V < 8; V++) T.push(C);
      }
      T.push(0);
      const W = E0(
        e,
        $,
        `Hull.${$}`,
        A,
        "hull_red",
        { extraMats: ["waterline_orange"], indices: T },
        !1
      );
      T0(W, [0, 1, 2], { keel: a, top: u, soil: 1.18 }), e.anchor($, `Anchor.${$}.upper`, [L, S, u]);
      const Z = S + f * (e.p("column_width") / 2), k = S + f * (e.p("column_base_width") / 2);
      for (let w = 0; w < 7; w++) {
        const I = L - 5.4 + w * 1.8;
        [
          [[I, k + f * 0.1, r + 0.25], [I, Z + f * 0.1, F]],
          [[I, Z + f * 0.1, F], [I, Z + f * 0.1, s]],
          [[I, Z + f * 0.1, s], [I, Z + f * 0.1, _]],
          [[I, Z + f * 0.1, _], [I, Z + f * 0.1, u - 0.2]]
        ].forEach(([V, E], M) => {
          e.rod($, `${$}.stiffener.${w}.${M}`, V, E, 0.15, M === 2 ? "waterline_orange" : "hull_red", void 0, 4);
        });
      }
      const G = L + 4.3, z = Z + f * 0.45;
      e.ladder($, `${$}.access_ladder`, [G, z, F + 0.2], [G, z, u + 1.2], 0.65, [0, f, 0], void 0, !0), e.box($, `${$}.landing`, [G, z, u + 0.1], [2.2, 1.45, 0.2], "steel"), e.rail($, `${$}.landing_guard`, [[G - 1, z + f * 0.75, u + 0.2], [G + 1, z + f * 0.75, u + 0.2]]);
    }
  }
  const p = "lower_cross_braces", b = e.p("cross_brace_center_baseline") - t, g = e.p("pontoon_center_spacing") - e.p("column_base_width");
  for (const D of [-1, 1]) {
    const f = D * c;
    e.box(p, `CrossBrace.${D}`, [f, 0, b], [e.p("cross_brace_width"), g, e.p("cross_brace_depth")], "hull_red"), e.box(p, `CrossBrace.${D}.walkway`, [f, 0, b + 1.26], [1.25, g - 0.3, 0.12], "steel");
    for (const y of [-1, 1])
      e.rail(p, `CrossBrace.${D}.guard.${y}`, [[f + y * 0.63, -g / 2 + 0.2, b + 1.32], [f + y * 0.63, g / 2 - 0.2, b + 1.32]]);
  }
}
function O2(e) {
  const t = "deck_box", a = e.deck, n = e.p("deck_underside_baseline") - e.p("operating_draft"), i = e.p("deck_length"), o = e.p("deck_width"), l = e0(i, o, e.p("deck_corner_chamfer")), c = e.p("moonpool_length") / 2, r = e.p("moonpool_width") / 2, u = [[c, r], [0, r], [-c, r], [-c, 0], [-c, -r], [0, -r], [c, -r], [c, 0]];
  x2(e, t, "Hull.DeckBox", l, u, n, a, "hull_red", "deck_green"), e.anchor(t, "SocketBow", [i / 2, 0, a]), e.anchor(t, "SocketStern", [-i / 2, 0, a]), e.anchor(t, "SocketBridge", [27, -5, a + 6.4]), e.anchor(t, "HotspotPropulsion", [-46.4, -29.28, -21.8]), e.anchor(t, "HotspotDrilling", [0, 0, e.floor]), e.anchor(t, "SocketMoonpool", [0, 0, n]);
  const s = w0.deck_box, _ = i / 2;
  for (const d of [-1, 1]) {
    const h = d * (_ + s.surface_offset_m), p = [d, 0, 0], b = d < 0 ? "Aft" : "Forward";
    i0(e, "deck_box", `Hull.Name.${b}`, "hull_name", [h, 0, e.deck - 2], s.name_size_m, p, "marking_white"), i0(e, "deck_box", `Hull.English.${b}`, "english", [h, 0, e.deck - 4.15], s.english_size_m, p, "marking_white");
  }
  const m = l.map(([d, h]) => [d, h, a + 0.08]);
  m.push(m[0]), e.rail(t, "Deck.Perimeter", m);
  for (const d of [-1, 1]) {
    const h = d * (o / 2 + 0.055);
    for (const p of [n + 0.35, n + 4.2, a - 0.15])
      e.box(t, `Deck.LongitudinalStringer.${d}.${p}`, [0, h, p], [i - 3, 0.16, 0.2], "hull_red");
    for (let p = 0; p < 11; p++) {
      const b = -i / 2 + 3 + p * (i - 6) / 10;
      e.box(t, `Deck.VerticalFrame.${d}.${p}`, [b, h, (a + n) / 2], [0.18, 0.14, a - n - 0.3], "hull_red");
    }
    [-33, -22, -10, 5, 18, 32].forEach((p, b) => {
      e.box(t, `Deck.FireCabinet.${d}.${b}`, [p, h - d * 0.55, a + 0.7], [0.7, 0.55, 1.2], "derrick_red"), e.box(t, `Deck.FireCabinetPlate.${d}.${b}`, [p, h - d * 0.83, a + 0.78], [0.32, 0.025, 0.36], "marking_white");
    });
  }
  for (const d of [-1, 1]) {
    const h = d * (i / 2 + 0.04);
    [-30, -20, -10, 0, 10, 20, 30].forEach((p, b) => {
      e.box(t, `Deck.EndFrame.${d}.${b}`, [h, p, (a + n) / 2], [0.15, 0.19, a - n - 0.3], "hull_red");
    });
  }
  for (const d of [-32, -25, 25, 32])
    e.box(t, `Deck.UnderGirder.${d}`, [d, 0, n - 0.3], [1, o - 2, 0.6], "dark_steel");
  for (const d of [-1, 1])
    e.box(t, `Deck.WellCoaming.${d}`, [0, d * r, a + 0.24], [2 * c, 0.14, 0.48], "safety_yellow"), e.rail(t, `Deck.WellGuard.${d}`, [[-c, d * r, a + 0.48], [c, d * r, a + 0.48]], void 0, void 0, void 0, 2.2), e.box(t, `Deck.WalkwayStripe.${d}`, [0, d * (o / 2 - 2.3), a + 0.012], [i - 5, 0.12, 0.02], "marking_white");
}
function Q(e, t, a) {
  return [e[0] + (t[0] - e[0]) * a, e[1] + (t[1] - e[1]) * a, e[2] + (t[2] - e[2]) * a];
}
function $2(e, t, a) {
  return Array.from({ length: 8 }, (n, i) => [
    e + a * Math.cos(Y(22.5 + i * 45)),
    t + a * Math.sin(Y(22.5 + i * 45))
  ]);
}
function l0(e, t, a, n, i, o, l, c) {
  const r = n.length, u = [
    ...n.map(([p, b]) => [p, b, o - l]),
    ...n.map(([p, b]) => [p, b, o]),
    ...i.map(([p, b]) => [p, b, o - l]),
    ...i.map(([p, b]) => [p, b, o])
  ], s = 0, _ = r, m = 2 * r, d = 3 * r, h = [];
  for (let p = 0; p < r; p++) {
    const b = (p + 1) % r;
    h.push([_ + p, _ + b, d + b, d + p]), h.push([s + b, s + p, m + p, m + b]), h.push([s + p, s + b, _ + b, _ + p]), h.push([m + b, m + p, d + p, d + b]);
  }
  return e.mesh(t, a, u, h, c, void 0, !1);
}
function w2(e) {
  const t = "derrick", a = e.deck, n = e.floor, i = e.p("drill_floor_length"), o = e.p("drill_floor_width"), [l, c] = _0.derrick.drill_floor_opening_m, r = _0.derrick.platform_thickness_m;
  l0(e, t, "DrillFloor.OpenMoonpoolFrame", e0(i, o, 0.8), e0(l, c, 0.22), n, r, "steel"), l0(e, t, "DrillFloor.MoonpoolSafetyMark", e0(l + 0.34, c + 0.34, 0.28), e0(l + 0.08, c + 0.08, 0.24), n + 0.012, 0.018, "marking_white");
  const u = a + 0.17, s = n - r - 0.08, _ = i / 2 - 1.35, m = o / 2 - 1.35, d = i / 2 - 2.2, h = o / 2 - 2.2, p = [], b = [];
  for (const [E, M] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const N = [E * _, M * m, u], H = [E * d, M * h, s];
    p.push(N), b.push(H), e.rod(t, `Substructure.Leg.${E}.${M}`, N, H, 0.55, "derrick_red"), e.box(t, `Substructure.BaseFoot.${E}.${M}`, N, [2.1, 2.1, 0.34], "derrick_red"), e.box(t, `Substructure.TopHead.${E}.${M}`, H, [1.8, 1.8, 0.28], "steel");
  }
  for (let E = 0; E < 4; E++) {
    const M = p[E], N = p[(E + 1) % 4], H = b[E], U = b[(E + 1) % 4];
    [0.25, 0.52, 0.79].forEach((q, K) => {
      const t0 = Q(M, H, q), d0 = Q(N, U, q);
      K % 2 === 1 ? (e.rod(t, `Substructure.Brace.${E}.${K}.A`, Q(M, H, q - 0.12), Q(N, U, q + 0.12), 0.16, "derrick_red"), e.rod(t, `Substructure.Brace.${E}.${K}.B`, Q(N, U, q - 0.12), Q(M, H, q + 0.12), 0.16, "derrick_red")) : e.rod(t, `Substructure.Brace.${E}.${K}.A`, t0, d0, 0.16, "steel");
    }), e.rod(t, `Substructure.SideBeam.${E}`, Q(M, H, 0.5), Q(N, U, 0.5), 0.2, "steel");
  }
  [
    [[-7.4, -7.1, n + 0.65], [3.8, 2.8, 1.3], "dark_steel"],
    [[7.4, -7.1, n + 0.65], [3.8, 2.8, 1.3], "dark_steel"],
    [[-7.4, 7.1, n + 0.65], [3.8, 2.8, 1.3], "steel"],
    [[7.4, 7.1, n + 0.65], [3.8, 2.8, 1.3], "steel"],
    [[-5.8, 0, n + 0.55], [2.4, 1.6, 1.1], "derrick_red"],
    [[5.8, 0, n + 0.55], [2.4, 1.6, 1.1], "derrick_red"]
  ].forEach(([E, M, N], H) => e.box(t, `DrillFloor.Equipment.${H}`, E, M, N));
  for (const E of [-1, 1]) {
    const M = E * 8.8;
    [-8.5, -4.8, 4.8, 8.5].forEach((N, H) => e.rod(t, `DrillFloor.PipeRack.${E}.${H}`, [N, M, n + 0.8], [N, M, n + 4.8], 0.12, "pipe_blue")), e.rod(t, `DrillFloor.ProcessPipe.${E}.lower`, [-9.5, M, n + 1.7], [9.5, M, n + 1.7], 0.16, "pipe_blue"), e.rod(t, `DrillFloor.ProcessPipe.${E}.upper`, [-9.5, M, n + 3.2], [9.5, M, n + 3.2], 0.1, "steel");
  }
  [-1.5, -0.5, 0.5, 1.5].forEach((E, M) => e.rod(t, `Moonpool.DrillString.${M}`, [E, 0, n - 2.8], [E, 0, n + 18], 0.23, "steel"));
  const D = e.p("derrick_base_width"), f = e.p("derrick_crown_width"), y = e.p("derrick_height"), S = Math.max(3, Math.round(e.p("derrick_bays"))), x = n + y, O = [], P = /* @__PURE__ */ new Set([1, 2, 4, 5, 7]);
  for (let E = 0; E <= S; E++) {
    const M = E / S, N = D / 2 * (1 - M) + f / 2 * M, H = n + y * M;
    if (O.push([[-N, -N, H], [N, -N, H], [N, N, H], [-N, N, H]]), E === 0 || E === 2 || E === 4 || E === 6 || E === S) {
      const U = N + (E < S ? 0.95 : 0.55), q = [[-U, -U, H], [U, -U, H], [U, U, H], [-U, U, H]], K = Math.max(0.62, U - 1);
      l0(e, t, `Derrick.ServicePlatform.${String(E).padStart(2, "0")}`, e0(2 * U, 2 * U, 0.28), e0(2 * K, 2 * K, 0.2), H, 0.16, "steel"), e.rail(t, `Derrick.PlatformRail.${String(E).padStart(2, "0")}`, [...q, q[0]], "safety_yellow", void 0, 1.1, 2.2);
    }
  }
  for (let E = 0; E < S; E++) {
    const M = P.has(E) ? "white" : "derrick_red";
    for (let N = 0; N < 4; N++)
      e.rod(t, `Derrick.Leg.${E}.${N}`, O[E][N], O[E + 1][N], 0.28, M), e.rod(t, `Derrick.BayBrace.${E}.${N}.A`, O[E][N], O[E + 1][(N + 1) % 4], 0.13, M), e.rod(t, `Derrick.BayBrace.${E}.${N}.B`, O[E][(N + 1) % 4], O[E + 1][N], 0.13, M);
  }
  const $ = x - 1.4;
  e.ladder(t, "Derrick.Ladder.Port", [-D / 2 - 0.35, -0.25, n + 0.7], [-f / 2 - 0.35, -0.25, $], 0.65, [-1, 0, 0], void 0, !0), e.ladder(t, "Derrick.Ladder.Starboard", [D / 2 + 0.35, 0.25, n + 0.7], [f / 2 + 0.35, 0.25, $], 0.65, [1, 0, 0], void 0, !0);
  const L = e.p("derrick_mast_height");
  e.rod(t, "Derrick.CrownMast", [0, 0, x], [0, 0, x + L], 0.16, "derrick_red"), e.rod(t, "Derrick.CrownMast.Antenna", [0, 0, x + L * 0.45], [0, 0, x + L], 0.07, "steel"), [-0.95, 0, 0.95].forEach((E, M) => e.sphere(t, `Derrick.CrownSheave.${M}`, [E, 0, x + 0.78], [0.55, 0.22, 0.55], "dark_steel")), e.rod(t, "Derrick.CrownSheave.Axle", [-1.3, 0, x + 0.78], [1.3, 0, x + 0.78], 0.12, "steel"), e.sphere(t, "Derrick.CrownBeacon", [0, 0, x + L + 0.12], [0.18, 0.18, 0.18], "nav_red");
  const F = w0.derrick, v = e.p("derrick_nameplate_fraction"), A = n + y * v, T = D / 2 * (1 - v) + f / 2 * v, W = e.p("derrick_nameplate_height"), Z = v - W / (2 * y), G = D / 2 * (1 - Z) + f / 2 * Z + F.walkway_enclosure_m + F.frame_gap_m, z = F.panel_thickness_m, w = 2 * (G + z);
  for (const [E, M] of [["Aft", [-1, 0, 0]], ["Forward", [1, 0, 0]], ["Starboard", [0, -1, 0]], ["Port", [0, 1, 0]]]) {
    const [N, H] = M, U = [N * (G + z / 2), H * (G + z / 2), A], q = N ? [z, w, W] : [w, z, W];
    e.box(t, `Derrick.NameplatePanel.${E}`, U, q, "white");
    const K = G + z + F.glyph_surface_gap_m;
    N ? (i0(e, t, `Derrick.Nameplate.${E}.CN`, "name", [N * K, 0, A + W * F.name_z_fraction], [w * F.name_width_fraction, W * F.name_height_fraction], M), i0(e, t, `Derrick.Nameplate.${E}.EN`, "english", [N * K, 0, A + W * F.english_z_fraction], [w * F.english_width_fraction, W * F.english_height_fraction], M)) : i0(e, t, `Derrick.CNOOC.${E}`, "cnooc", [0, H * K, A], [w * 0.9, W * F.logo_height_fraction], M);
    for (const t0 of [-1, 1]) {
      const d0 = [N * T + H * t0 * T, H * T - N * t0 * T, A], P0 = [N * G + H * t0 * T, H * G - N * t0 * T, A];
      e.rod(t, `Derrick.NameplateBracket.${E}.${t0}`, d0, P0, 0.08, "steel");
    }
  }
  for (const E of [-1.05, 1.05]) e.rod(t, `Derrick.TopDriveGuide.${E}`, [E, 0, n + 1], [E, 0, x - 1], 0.075, "dark_steel");
  const { mount: I, joint: C, content: V } = a0("DerrickTopDriveTravel", e.dynamic, [0, 0, n + 4]);
  return I.userData.componentId = t, C.userData.componentId = t, e.nodes.set("DerrickTopDriveTravel", C), e.box(t, "TopDrive.Housing", [0, 0, 0], [2, 2, 2.2], "dark_steel", V), e.box(t, "TopDrive.LowerBlock", [0, 0, -1.08], [1.35, 1.35, 0.26], "derrick_red", V), e.rod(t, "TopDrive.Spindle", [0, 0, -1.52], [0, 0, 1.52], 0.17, "steel", V), e.sphere(t, "TopDrive.Crown", [0, 0, 1.42], [0.32, 0.32, 0.32], "steel", V), { topDriveNode: C.name };
}
function m0(e, t, a, n, i, o, l) {
  const [c, r, u] = n, [s, _, m] = i;
  o === "y" ? (e.box(t, `${a}.Frame`, [c, r, u], [s + 0.28, _, m + 0.28], "dark_steel"), e.box(t, `${a}.Glass`, [c, r < 0 ? r - 0.045 : r + 0.045, u], [s, 0.08, m], "glass")) : (e.box(t, `${a}.Frame`, [c, r, u], [_, s + 0.28, m + 0.28], "dark_steel"), e.box(t, `${a}.Glass`, [c < l ? c - 0.045 : c + 0.045, r, u], [0.08, s, m], "glass"));
}
function P2(e) {
  const t = "accommodation", a = _0.accommodation, n = e.p("accommodation_x"), i = e.p("accommodation_y"), o = e.p("accommodation_length"), l = e.p("accommodation_width"), c = Math.max(1, Math.round(e.p("accommodation_storeys"))), r = e.p("accommodation_storey_height"), u = e.deck, s = u + c * r, _ = i - l / 2, m = i + l / 2, d = n - o / 2, h = n + o / 2, p = 0.35, b = c * r - 0.12;
  e.box(t, "Accommodation.Wall.Aft", [d, i, u + b / 2], [p, l, b], "cream"), e.box(t, "Accommodation.Wall.Forward", [h, i, u + b / 2], [p, l, b], "cream"), e.box(t, "Accommodation.Wall.Rear", [n, m, u + b / 2], [o, p, b], "cream");
  const g = a.service_door_center_offsets_m.slice(0, 2).map((w) => n + w), D = a.service_door_width_m, f = a.service_door_height_m, y = u + 0.42, S = 0.12, x = f + 0.12, O = y + f + 0.14;
  for (let w = 0; w < c; w++) {
    const I = u + w * r;
    let C = u + (w + 1) * r;
    if (w > 0) {
      w === c - 1 && (C = s - 0.16), e.box(t, `Accommodation.Wall.Front.${w}`, [n, _, (I + C) / 2], [o, p, C - I], "cream");
      continue;
    }
    const V = [d, ...g.flatMap((E) => [E - D / 2, E + D / 2]), h];
    for (let E = 0; E < V.length; E += 2) {
      const M = V[E], N = V[E + 1];
      N - M > 0.02 && e.box(t, `Accommodation.Wall.Front.Ground.${E / 2}`, [(M + N) / 2, _, (I + C) / 2], [N - M, p, C - I], "cream");
    }
    g.forEach((E, M) => {
      e.box(t, `Accommodation.Wall.Front.Lintel.${M + 1}`, [E, _, (O + C) / 2], [D + S * 2, p, C - O], "cream");
    });
  }
  for (let w = 0; w <= c; w++) {
    let I = u + w * r;
    w === c && (I -= 0.08), e.box(t, `Accommodation.FloorSlab.${w}`, [n, i, I], [o + 0.1, l + 0.1, 0.16], "steel");
  }
  [n - o / 2, n - o / 2 + 5.5, n - o / 2 + 11, n - o / 2 + 16.5, n + o / 2].forEach((w, I) => {
    (g.some((E) => Math.abs(w - E) < D / 2 + 0.08) ? [[u, y - 0.08], [O + 0.03, s - 0.16]] : [[u, s - 0.16]]).forEach(([E, M], N) => {
      M > E && e.box(t, `Accommodation.Pilaster.${I}.${N}`, [w, _ - 0.035, (E + M) / 2], [0.16, 0.1, M - E], "white");
    }), e.box(t, `Accommodation.Pilaster.Port.${I}`, [w, m + 0.035, u + c * r / 2], [0.16, 0.1, c * r], "white");
  });
  const P = [n - 9, n - 6, n - 2.7, n + 2.7, n + 6, n + 9];
  for (let w = 0; w < c; w++) {
    const I = u + w * r + 1.78;
    P.forEach((C, V) => {
      g.some((E) => Math.abs(C - E) < 0.9) || (m0(e, t, `Accommodation.StarboardWindow.${w}.${V}`, [C, _ - p / 2 - 0.05, I], [2.05, 0.11, 1.24], "y", n), m0(e, t, `Accommodation.PortWindow.${w}.${V}`, [C, m + p / 2 + 0.05, I], [2.05, 0.11, 1.24], "y", n));
    });
    for (const [C, V] of [["aft", n - o / 2 - p / 2 - 0.05], ["forward", n + o / 2 + p / 2 + 0.05]])
      [i - 17, i - 9, i, i + 9, i + 17].forEach((E, M) => {
        m0(e, t, `Accommodation.${C}Window.${w}.${M}`, [V, E, I], [2.05, 0.11, 1.22], "x", n);
      });
  }
  for (let w = 0; w < c; w++) {
    const I = u + 0.34 + w * r;
    for (const [C, V] of [["starboard", _ - 0.72], ["port", m + 0.72]]) {
      e.box(t, `Accommodation.Walkway.${C}.${w}`, [n, V, I], [o - 0.5, 1.35, 0.16], "steel");
      const E = C === "starboard" ? g.map((H) => [H - D / 2 - 1, H + D / 2 + 1]) : [], M = [];
      let N = d + 0.25;
      for (const [H, U] of E)
        M.push([N, H]), N = U;
      M.push([N, h - 0.25]), M.forEach(([H, U], q) => e.rail(t, `Accommodation.WalkwayRail.${C}.${w}.${q}`, [[H, V, I + 0.08], [U, V, I + 0.08]], "safety_yellow", void 0, void 0, 2.1));
    }
  }
  const $ = d + 0.85, L = _ - 3, F = u + r + 0.34;
  e.stairs(t, "Accommodation.ExternalStair.Lower", [$, L, u], [$, _ - 0.72, F], 1.15), e.box(t, "Accommodation.ExternalStair.UpperLanding", [$, _ - 0.72, F], [1.45, 1.45, 0.14], "steel");
  const v = d + 3.2;
  e.stairs(t, "Accommodation.ExternalStair.Upper", [$, _ - 0.72, F], [v, L, s], 1.15), e.box(t, "Accommodation.ExternalStair.RoofLanding", [v, L, s - 0.04], [1.45, 1.45, 0.12], "steel");
  const A = _ - 0.05;
  e.box(t, "Accommodation.ExternalStair.RoofBridge", [v, (L + A) / 2, s - 0.1], [1.35, A - L, 0.2], "steel");
  for (const w of [-1, 1])
    e.rail(t, `Accommodation.ExternalStair.RoofBridgeRail.${w}`, [[v + w * 0.675, L, s], [v + w * 0.675, A, s]], "safety_yellow", void 0, void 0, 1.8);
  e.rail(t, "Accommodation.ExternalStair.RoofLandingRail", [[v - 0.65, L - 0.65, s], [v + 0.65, L - 0.65, s]], "safety_yellow", void 0, void 0, 1.2);
  const T = e.p("helideck_x"), W = e.p("helideck_y"), Z = e.p("helideck_diameter") / 2, k = W + Z * Math.cos(Y(22.5)), G = [[h - 1.6, i - 16], [h - 0.2, i - 16], [T + 0.7, k - 0.03], [T - 0.7, k - 0.03]];
  e.plate(t, "Accommodation.RoofHelideckLink", G, s + 0.02, 0.1, "steel"), e.rail(t, "Accommodation.RoofHelideckLinkRail", [[G[0][0], G[0][1], s + 0.02], [G[3][0], G[3][1], s + 0.02]], "safety_yellow", void 0, void 0, 1.8);
  const z = [];
  g.forEach((w, I) => {
    const C = I + 1, V = [w - D / 2, _ - p / 2 - 0.04, y + f / 2], { mount: E, joint: M, content: N } = a0(`Door_${C}_Hinge`, e.dynamic, V);
    E.userData.componentId = t, M.userData.componentId = t, e.nodes.set(`Door_${C}_Hinge`, M), e.box(t, `Door_${C}.Panel`, [D / 2, -0.04, 0], [D, 0.1, f], "cream", N), e.box(t, `Door_${C}.Handle`, [D - 0.18, -0.12, 0], [0.07, 0.08, 0.24], "dark_steel", N);
    const H = _ - p / 2 - 0.02, U = V[2];
    e.box(t, `Door_${C}.Frame.Left`, [V[0] - S / 2, H, U], [S, 0.16, x], "dark_steel"), e.box(t, `Door_${C}.Frame.Right`, [V[0] + D + S / 2, H, U], [S, 0.16, x], "dark_steel"), e.box(t, `Door_${C}.Frame.Header`, [V[0] + D / 2, H, U + x / 2 - S / 2], [D + S * 2, 0.16, S], "dark_steel"), e.box(t, `Door_${C}.Threshold`, [w, _ - 0.055, y], [D + S * 2, 0.18, 0.08], "steel"), z.push(M.name);
  }), [[18.5, 12.5, 2.4, 3, 1.1], [22.2, 12.5, 2.4, 3, 1.1], [18.5, 7.4, 2, 1.8, 0.85]].forEach(([w, I, C, V, E], M) => {
    e.box(t, `Accommodation.RoofHVAC.${M}`, [w, I, s + E / 2], [C, V, E], "steel"), e.rod(t, `Accommodation.RoofDuct.${M}`, [w, I, s + E], [w, I, s + E + 0.65], 0.16, "pipe_blue");
  }), e.sphere(t, "Accommodation.SatelliteRadome", [23.5, 11.5, s + 1.9], [1.25, 1.25, 0.92], "white"), e.rod(t, "Accommodation.SatelliteMast", [23.5, 11.5, s + 2.5], [23.5, 11.5, s + 4], 0.075, "dark_steel"), e.sphere(t, "Accommodation.RoofNavLight", [23.5, 11.5, s + 4.1], [0.16, 0.16, 0.16], "nav_red"), [[18, u + 1.2], [36, u + 1.2], [18, u + 4.4], [36, u + 4.4]].forEach(([w, I], C) => {
    e.box(t, `Accommodation.SafetyCabinet.${C}`, [w, _ - p / 2 - 0.08, I], [0.72, 0.16, 1], "safety_yellow");
  });
  for (let w = 0; w < 6; w++)
    e.box(t, `Accommodation.Louver.${w}`, [n - 8 + w * 3.2, m + p / 2 + 0.08, s - 0.75], [1.45, 0.1, 0.52], "dark_steel");
  return e.label(t, "Accommodation.Nameplate.Port", [n, m + p / 2 + 0.14, u + 4.8], [9.2, 1.45], [0, 1, 0], "nameplate"), { doorNodes: z };
}
function M2(e) {
  const t = "helideck", a = e.p("helideck_x"), n = e.p("helideck_y"), i = e.deck, o = e.p("helideck_above_main"), l = i + o + _0.helideck.surface_offset_m, c = e.p("helideck_diameter") / 2, r = $2(a, n, c), u = [...r.map(([f, y]) => [f, y, l - 0.2]), ...r.map(([f, y]) => [f, y, l])], s = [Array.from({ length: 8 }, (f, y) => 7 - y), Array.from({ length: 8 }, (f, y) => 8 + y)];
  for (let f = 0; f < 8; f++) s.push([f, (f + 1) % 8, (f + 1) % 8 + 8, f + 8]);
  e.mesh(t, "Helideck.LandingSurface", u, s, "deck_green", void 0, !1);
  const _ = l - 0.55, m = r.map(([f, y]) => [f, y, _]);
  for (let f = 0; f < 8; f++)
    e.rod(t, `Helideck.UndersideRadial.${f}`, [a, n, _], m[f], 0.14, "dark_steel"), e.rod(t, `Helideck.UndersidePerimeter.${f}`, m[f], m[(f + 1) % 8], 0.13, "steel");
  const d = [[a - 0.3, n + 5.2, i], [a - 0.3, n - 6, i], [a - 4.5, n - 10, i], [a - 0.3, n + 12.5, i]], h = [[a - 0.3, n + c * 0.9222, _], [a - 0.3, n - c * 0.9222, _], [a - 9.2, n - 8.9, _], [a - 0.3, n + 12.5, _]];
  d.forEach((f, y) => e.rod(t, `Helideck.DeckSupport.${y}`, f, h[y], 0.18, "dark_steel")), e.rod(t, "Helideck.DeckSupport.Tie.0.3", d[0], d[3], 0.14, "steel"), e.rod(t, "Helideck.DeckSupport.Tie.1.2", d[1], d[2], 0.14, "steel");
  for (const f of [0, 2, 4, 6])
    e.rod(t, `Helideck.Hanger.${f}`, [a, n, _], [r[f][0], r[f][1], l - 0.2], 0.08, "steel");
  const p = (f) => Array.from({ length: 32 }, (y, S) => [a + f * Math.cos(B * S / 32), n + f * Math.sin(B * S / 32)]);
  l0(e, t, "Helideck.YellowDValueRing", p(9.15), p(8.35), l + 0.035, 0.018, "safety_yellow");
  const b = l + 0.055;
  e.box(t, "Helideck.HMark.Left", [a - 1.35, n, b], [0.45, 3.9, 0.025], "marking_white"), e.box(t, "Helideck.HMark.Right", [a + 1.35, n, b], [0.45, 3.9, 0.025], "marking_white"), e.box(t, "Helideck.HMark.Crossbar", [a, n, b], [2.7, 0.45, 0.025], "marking_white");
  for (let f = 0; f < 8; f++) {
    const y = B * f / 8;
    e.sphere(t, `Helideck.EdgeLight.${f}`, [a + 12.45 * Math.cos(y), n + 12.45 * Math.sin(y), l + 0.16], [0.12, 0.12, 0.12], "nav_green");
  }
  const g = c + 0.58, D = Array.from({ length: 8 }, (f, y) => [a + g * Math.cos(B * y / 8), n + g * Math.sin(B * y / 8), l - 0.08]);
  D.forEach((f, y) => {
    const S = D[(y + 1) % 8];
    e.rod(t, `Helideck.NetPost.${y}`, f, [f[0], f[1], l + 0.47], 0.035, "steel", void 0, 6), e.rod(t, `Helideck.NetCable.${y}`, [f[0], f[1], l + 0.42], [S[0], S[1], l + 0.42], 0.035, "safety_yellow", void 0, 6);
  }), e.box(t, "Helideck.FireCabinet.North", [a, n + c + 0.6, l - 0.4], [1, 0.38, 1], "safety_yellow"), e.box(t, "Helideck.FireCabinet.East", [a + c + 0.35, n, l - 0.4], [0.38, 1, 1], "safety_yellow");
}
function R2(e) {
  const { topDriveNode: t } = w2(e), { doorNodes: a } = P2(e);
  return M2(e), { topDriveNode: t, doorNodes: a };
}
function N2(e, t, a, n, i, o, l) {
  const c = e.n(Math.max(...i.map(([, _]) => _))), r = i.length, u = [];
  for (const [_, m] of i)
    for (let d = 0; d < c; d++) {
      const h = B * d / c;
      u.push([n[0] + _, n[1] + m * Math.cos(h), n[2] + m * Math.sin(h)]);
    }
  const s = [];
  for (let _ = 0; _ < r; _++)
    for (let m = 0; m < c; m++)
      s.push([_ * c + m, _ * c + (m + 1) % c, (_ + 1) % r * c + (m + 1) % c, (_ + 1) % r * c + m]);
  e.add(t, a, u, $0(u, s), o, l, !0);
}
function p0(e, t, a, n, i, o = "derrick_red", l = [0, 0, 1], c) {
  const r = new R.Vector3(...l).normalize(), u = Math.abs(r.x) < 0.9 ? new R.Vector3(1, 0, 0) : new R.Vector3(0, 1, 0), s = new R.Vector3().crossVectors(r, u).normalize(), _ = new R.Vector3().crossVectors(r, s), m = new R.Vector3(...n), d = 12;
  for (let h = 0; h < d; h++) {
    const p = B * h / d, b = B * (h + 1) / d, g = m.clone().addScaledVector(s, i * Math.cos(p)).addScaledVector(_, i * Math.sin(p)), D = m.clone().addScaledVector(s, i * Math.cos(b)).addScaledVector(_, i * Math.sin(b));
    e.rod(t, `${a}.ring.${h}`, [g.x, g.y, g.z], [D.x, D.y, D.z], i * 0.09, o, c, 5);
  }
  for (const h of [s, _]) {
    const p = m.clone().addScaledVector(h, -i), b = m.clone().addScaledVector(h, i);
    e.rod(t, `${a}.spoke`, [p.x, p.y, p.z], [b.x, b.y, b.z], i * 0.07, o, c, 5);
  }
}
function I2(e) {
  const t = [];
  for (const a of f0.equipment_slots.filter((n) => n.type === "crane")) {
    const n = a.component_id, i = n.replace(/^crane_/, ""), o = "Crane" + i.charAt(0).toUpperCase() + i.slice(1), [l, c] = a.xy_m, r = e.deck + e.p("crane_pivot_above_main"), u = n === "crane_auxiliary", s = u ? 0.62 : 1;
    e.rod(n, `${o}.Pedestal`, [l, c, e.deck], [l, c, r - 0.9], 1.75 * s, "safety_yellow");
    for (const [A, T] of [[e.deck + 0.3, 2.1], [r - 1.2, 2], [r - 0.95, 2.14]])
      e.rod(n, `${o}.Flange.${A}`, [l, c, A], [l, c, A + 0.16], T * s, "dark_steel");
    const _ = Y(a.boom_azimuth_deg), { mount: m, joint: d, content: h } = a0(`${o}_SlewPivot`, e.dynamic, [l, c, r]);
    m.userData.componentId = n, d.userData.componentId = n, e.nodes.set(`${o}_SlewPivot`, d), d.rotation.y = _, e.box(n, `${o}.SlewMachinery`, [-0.8, 0, 0.15], [5.5 * s, 4.8 * s, 2.3 * s], "safety_yellow", h), e.box(n, `${o}.Counterweight`, [-3.2 * s, 0, 0.05], [1.2 * s, 4.5 * s, 2.2 * s], "dark_steel", h), e.box(n, `${o}.Cab`, [0.7, -2.15 * s, 1.15], [2.2 * s, 1.55 * s, 2.4 * s], "cream", h), e.box(n, `${o}.CabGlass`, [0.95, -2.95 * s, 1.65], [1.55 * s, 0.026, 1.1 * s], "glass", h), e.box(n, `${o}.CabFrontGlass`, [1.82 * s, -2.15 * s, 1.65], [0.026, 1.13 * s, 1.1 * s], "glass", h);
    const p = a.mast_height_m;
    for (const A of [-1, 1])
      e.rod(n, `${o}.MastLeg.${A}`, [-2.4, A * 1.05 * s, 0.9], [-3, A * 0.45 * s, p], 0.33 * s, "safety_yellow", h, 4, 0.19 * s);
    const b = u ? 3 : 5;
    for (let A = 1; A < b; A++) {
      const T = p * A / b;
      e.rod(n, `${o}.MastWeb.${A}`, [-2.4 - 0.6 * A / 5, -0.9 * s, T], [-2.4 - 0.6 * A / 5, 0.9 * s, T], 0.13 * s, "safety_yellow", h, 4);
    }
    e.rod(n, `${o}.MastCrosshead`, [-3, -0.9 * s, p], [-3, 0.9 * s, p], 0.22 * s, "safety_yellow", h), e.ladder(n, `${o}.MastLadder`, [-3, -0.8 * s, 1.5], [-3.2, -0.8 * s, p - 0.3], 0.5, [-1, 0, 0], h, !1), e.rail(n, `${o}.MachineRail`, [[-3.8, -2.7, 1.4], [1.8, -2.7, 1.4], [1.8, 2.7, 1.4], [-3.8, 2.7, 1.4]], "safety_yellow", h, 0.9);
    const g = a.boom_length_m, D = e.p("crane_boom_width") * s, f = X.detail.crane_boom_height_m * s, { joint: y, content: S } = a0(`${o}_BoomPivot`, h, [0, 0, 1]);
    y.userData.componentId = n, e.nodes.set(`${o}_BoomPivot`, y), y.rotation.x = -Y(a.stowed_boom_elevation_deg);
    const x = u ? 6 : X.detail.crane_boom_bays, O = X.detail.crane_boom_chord_radius_m * s, P = (A) => {
      const T = 1 - 0.45 * A;
      return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([W, Z]) => [g * A, W * D * 0.5 * T, Z * f * 0.5 * T]);
    }, $ = Array.from({ length: x + 1 }, (A, T) => P(T / x));
    for (let A = 0; A < 4; A++) e.rod(n, `${o}.BoomChord.${A}`, $[0][A], $[x][A], O, u ? "dark_steel" : "safety_yellow", S, 8);
    for (let A = 0; A < x; A++)
      for (let T = 0; T < 4; T++)
        e.rod(n, `${o}.BoomBrace.${A}.${T}`, $[A][T], $[A + 1][(T + 1) % 4], O * 0.52, "steel", S, 6), e.rod(n, `${o}.BoomRing.${A}.${T}`, $[A][T], $[A][(T + 1) % 4], O * 0.72, "dark_steel", S, 6);
    e.rod(n, `${o}.HingePin`, [0, -D * 0.8, 0], [0, D * 0.8, 0], 0.38 * s, "steel", S), e.box(n, `${o}.BoomHead`, [g, 0, 0], [0.65, D * 0.75, f * 0.7], "safety_yellow", S), [-0.32, 0.32].forEach((A) => e.rod(n, `${o}.TipSheave.${A}`, [g, A - 0.12, 0], [g, A + 0.12, 0], 0.4 * s, "steel", S));
    const L = [];
    [-0.65, 0.65].forEach((A, T) => {
      const W = e.empty(`${o}_Stay_${T}`, n, [-3, A * s, p], h);
      e.rod(n, `${o}.StayWire.${T}`, [0, 0, 0], [0, 0, 1], 0.045 * s, "dark_steel", W, 6), L.push(W.name);
    });
    const F = e.empty(`${o}_HoistWire`, n, [0, 0, 0], h);
    e.rod(n, `${o}.HoistCable`, [0, 0, 0], [0, 0, -1], 0.055 * s, "dark_steel", F, 6);
    const v = e.empty(`${o}_Hook`, n, [0, 0, 0], h);
    e.box(n, `${o}.HookBlock`, [0, 0, 0], [1.25 * s, 0.7 * s, 1.65 * s], "safety_yellow", v), e.rod(n, `${o}.HookNeck`, [0, 0, -0.75 * s], [0, 0, -1.28 * s], 0.15 * s, "steel", v);
    for (let A = 0; A < 7; A++) {
      const T = Y(-70 + A * 250 / 7), W = Y(-70 + (A + 1) * 250 / 7);
      e.rod(n, `${o}.HookCurve.${A}`, [0.42 * Math.cos(T) * s, 0, (-1.5 + 0.42 * Math.sin(T)) * s], [0.42 * Math.cos(W) * s, 0, (-1.5 + 0.42 * Math.sin(W)) * s], 0.11 * s, "steel", v, 8);
    }
    t.push({
      componentId: n,
      slew: d.name,
      boom: y.name,
      hook: v.name,
      wire: F.name,
      stays: L,
      boomLength: g,
      boomBaseZ: 1,
      mastHeight: p,
      factor: s,
      azimuth: _,
      initialLuffDeg: a.stowed_boom_elevation_deg
    });
  }
  return t;
}
function T2(e) {
  const t = "thrusters", a = [], n = -e.p("operating_draft"), i = e.p("thruster_axis_below_keel"), o = e.p("thruster_propeller_diameter") / 2;
  for (const l of f0.thruster_slots) {
    const c = l.id, [r, u] = l.native_xy_m, s = `Thruster_${c}`, { mount: _, joint: m, content: d } = a0(`${s}_AzimuthPivot`, e.dynamic, [r, u, n]);
    _.userData.componentId = t, m.userData.componentId = t, e.nodes.set(`${s}_AzimuthPivot`, m);
    const { joint: h, content: p } = a0(`${s}_SpinPivot`, d, [0, 0, -i]);
    h.userData.componentId = t, e.nodes.set(`${s}_SpinPivot`, h), e.rod(t, `${s}.UpperBearing`, [0, 0, -0.15], [0, 0, -0.75], 0.7, "hull_red", d), e.box(t, `${s}.SupportFoil`, [0.05, 0, -1], [1.1, 0.48, 1.45], "steel", d), N2(e, t, `${s}.KortNozzle`, [0, 0, -i], [[-1, 1.9], [-0.72, 2.02], [0.72, 2.02], [1, 1.9], [1, 1.84], [-1, 1.84]], "steel", d), e.rod(t, `${s}.ShaftHub`, [-0.7, 0, 0], [0.75, 0, 0], 0.38, "dark_steel", p, void 0, 0.2);
    for (let b = 0; b < 4; b++) {
      const g = b * B / 4, D = [];
      for (const y of [0, 0.28, 0.62, 1]) {
        const S = 0.36 + (o - 0.42) * y, x = g + 0.22 * y, O = 0.4 + 0.38 * Math.sin(y * Math.PI), P = Y(34 - 18 * y), $ = new R.Vector3(0, Math.cos(x), Math.sin(x)), L = new R.Vector3(0, -Math.sin(x), Math.cos(x));
        for (const [F, v] of [[-0.5, -1], [0.5, -1], [0.5, 1], [-0.5, 1]]) {
          const A = $.clone().multiplyScalar(S).addScaledVector(L, F * O * Math.cos(P));
          A.x += F * O * Math.sin(P) + v * 0.035, D.push([A.x, A.y, A.z]);
        }
      }
      const f = [[3, 2, 1, 0], [12, 13, 14, 15]];
      for (let y = 0; y < 3; y++) for (let S = 0; S < 4; S++) f.push([y * 4 + S, y * 4 + (S + 1) % 4, (y + 1) * 4 + (S + 1) % 4, (y + 1) * 4 + S]);
      e.add(t, `${s}.Blade.${b}`, D, $0(D, f), "steel", p, !0);
    }
    a.push({
      id: c,
      azimuthNode: m.name,
      spinNode: h.name,
      xM: r,
      yM: u,
      keelM: n,
      depthM: i,
      diameterM: o * 2
    });
  }
  return a;
}
function L2(e, t, a, n, i, o, l) {
  const c = [];
  for (let _ = 0; _ < 3; _++) {
    const m = i + (_ / 2 - 0.5) * 0.58;
    for (let d = 0; d < 4; d++) {
      const h = n + (d / 3 - 0.5) * 0.78, p = l * (1.7 * Math.sqrt(Math.max(1e-3, 1 - (h / 5) ** 2 - (m / 1.6) ** 2)) + 0.02);
      c.push([h, p, m]);
    }
  }
  const s = [];
  for (let _ = 0; _ < 2; _++)
    for (let m = 0; m < 3; m++) {
      const d = [_ * 4 + m, _ * 4 + m + 1, (_ + 1) * 4 + m + 1, (_ + 1) * 4 + m];
      s.push(l > 0 ? d.reverse() : d);
    }
  e.add(t, a, c, s, "glass", o);
}
function C2(e) {
  for (const t of f0.equipment_slots.filter((a) => a.type === "lifeboat")) {
    const a = t.component_id, n = Number(a.split("_").pop()), [i, o] = t.xy_m, l = e.deck + 2.4, c = e.empty(`Lifeboat_${n}_Root`, a, [i, o, l], "Fixed");
    e.sphere(a, `Lifeboat.${n}.Capsule`, [0, 0, 0], [5, 1.7, 1.6], "lifeboat_orange", c, 32);
    for (const r of [-1, 1])
      [-2.8, -1.4, 0, 1.4, 2.8].forEach((u, s) => L2(e, a, `Lifeboat.${n}.Window.${r}.${s}`, u, 0.4, c, r));
    e.box(a, `Lifeboat.${n}.RoofHatch`, [0, 0, 1.6], [1.4, 0.9, 0.11], "lifeboat_orange", c), e.box(a, `Lifeboat.${n}.HatchSeal`, [0, 0, 1.55], [1.5, 1, 0.055], "rubber", c);
    for (const r of [-1, 1]) {
      e.box(a, `Lifeboat.${n}.Cradle.${r}`, [r * 3, 0, -1.94], [1, 3.2, 0.6], "dark_steel", c);
      for (const u of [-1, 1]) e.rod(a, `Lifeboat.${n}.CradlePost.${r}.${u}`, [r * 3, u * 1.35, -2.35], [r * 3, u * 1.35, -1.4], 0.12, "steel", c, 8);
      e.rod(a, `Lifeboat.${n}.DavitUpright.${r}`, [r * 3, 2.1, -2.35], [r * 3, 2.1, 2.2], 0.16, "steel", c, 8), e.rod(a, `Lifeboat.${n}.DavitArm.${r}`, [r * 3, 2.1, 2.2], [r * 3, 0, 2.6], 0.17, "steel", c, 8), e.rod(a, `Lifeboat.${n}.ParkedWire.${r}`, [r * 3, 0, 2.6], [r * 3, 0, 1.15], 0.032, "dark_steel", c, 5);
    }
    e.rod(a, `Lifeboat.${n}.GrabRail`, [-2.7, 0, 1.3], [2.7, 0, 1.3], 0.045, "marking_white", c, 6);
  }
}
function G2(e) {
  const t = e.deck;
  let a = "process_riser";
  e.box(a, "RiserBank.Skid", [-5, -19, t + 0.3], [22, 6, 0.6], "dark_steel");
  for (let i = 0; i < 10; i++) {
    const o = -14.7 + i * 2.15, l = -19;
    e.rod(a, `ServiceVessel.${i}.Body`, [o, l, t + 1.1], [o, l, t + 6.25], 0.64, "white"), e.sphere(a, `ServiceVessel.${i}.Crown`, [o, l, t + 6.25], [0.64, 0.64, 0.4], "white", void 0, 16), e.sphere(a, `ServiceVessel.${i}.Bottom`, [o, l, t + 1.1], [0.64, 0.64, 0.36], "white", void 0, 16), e.rod(a, `ServiceVessel.${i}.TopValve`, [o, l, t + 6.45], [o, l, t + 7], 0.16, "steel");
    for (const c of [t + 1.5, t + 4.9]) e.rod(a, `ServiceVessel.${i}.Band.${c}`, [o, l, c], [o, l, c + 0.12], 0.68, "steel");
    for (const c of [-1, 1]) e.rod(a, `ServiceVessel.${i}.Leg.${c}`, [o, l + c * 0.4, t + 0.55], [o, l + c * 0.4, t + 1.12], 0.09, "dark_steel", void 0, 6);
    e.rod(a, `ServiceVessel.${i}.Outlet`, [o, l - 0.5, t + 1.7], [o, -21.3, t + 1.7], 0.13, "steel"), e.rod(a, `ServiceVessel.${i}.GaugeStem`, [o, l - 0.62, t + 3.8], [o, l - 0.82, t + 3.8], 0.11, "steel"), e.rod(a, `ServiceVessel.${i}.Gauge`, [o, l - 0.82, t + 3.8], [o, l - 0.9, t + 3.8], 0.2, "cream"), p0(e, a, `ServiceVessel.${i}.Wheel`, [o, -20.5, t + 2.2], 0.25);
  }
  [[0.2, 1.7], [0.11, 2.3], [0.1, 5.7]].forEach(([i, o], l) => e.rod(a, `RiserBank.Header.${l}`, [-15.2, -21.3, t + o], [6.8, -21.3, t + o], i, l === 0 ? "pipe_blue" : "steel")), e.rail(a, "RiserBank.AccessGuard", [[-16, -22, t + 0.6], [6, -22, t + 0.6]]), e.box(a, "RiserBank.AccessPlatform", [-5, -22, t + 0.49], [22, 1.1, 0.18], "steel");
  for (let i = 0; i < 3; i++) e.rod(a, `UtilityRiser.${i}`, [10.4 + i * 0.33, -12.3, t + 0.8], [10.4 + i * 0.33, -12.3, e.floor - 0.4], 0.1, i === 0 ? "pipe_blue" : "steel");
  a = "process_pipe_rack", e.box(a, "PipeRack.SupportBed", [-25, -2, t + 0.65], [16, 14, 0.45], "dark_steel");
  for (const i of [-31, -23]) for (const o of [-7, 3]) e.box(a, `PipeRack.Foot.${i}.${o}`, [i, o, t + 0.3], [0.6, 0.6, 0.6], "steel");
  for (let i = 0; i < 8; i++) {
    const o = -7.4 + i * 1.45;
    for (let l = 0; l < 2; l++) e.rod(a, `PipeRack.Pipe.${i}.${l}`, [-32.5, o, t + 1.08 + l * 0.54], [-17.5, o, t + 1.08 + l * 0.54], 0.23, "dark_steel");
  }
  for (const i of [-31, -25, -19]) e.box(a, `PipeRack.CrossFrame.${i}`, [i, -2, t + 0.9], [0.18, 13.5, 0.25], "steel");
  e.rail(a, "PipeRack.Guard", [[-33, -9, t + 0.9], [-33, 5, t + 0.9]]), [[-7, 22], [4, 24], [-23, 17]].forEach(([i, o], l) => {
    e.box(a, `ProcessSkid.${l}.Base`, [i, o, t + 0.35], [8, 5, 0.7], "dark_steel"), e.box(a, `ProcessSkid.${l}.Housing`, [i - 1, o, t + 2], [4.5, 4.3, 2.7], "cream"), e.box(a, `ProcessSkid.${l}.Louver`, [i - 1, o - 2.18, t + 2], [3.5, 0.04, 1.9], "dark_steel");
    for (let c = 0; c < 8; c++) e.box(a, `ProcessSkid.${l}.LouverFin.${c}`, [i - 1, o - 2.24, t + 1.2 + c * 0.23], [3.5, 0.16, 0.07], "steel");
    e.rod(a, `ProcessSkid.${l}.Motor`, [i + 2, o - 1, t + 1.8], [i + 2, o + 1, t + 1.8], 0.7, "pipe_blue"), e.rod(a, `ProcessSkid.${l}.Exhaust`, [i - 0.5, o + 0.8, t + 3.3], [i - 0.5, o + 0.8, t + 5.2], 0.25, "steel"), e.rod(a, `ProcessSkid.${l}.Outlet`, [i + 2, o, t + 0.9], [i + 2, o - 3, t + 0.9], 0.22, "steel"), p0(e, a, `ProcessSkid.${l}.HandWheel`, [i + 2, o - 2, t + 1.6], 0.35);
  }), a = "deck_box";
  let n = 0;
  for (const i of [-1, 1])
    for (const o of [-1, 1])
      for (const l of [31.5, 35, 38.5]) {
        const c = i * l, r = o * 33.3;
        n++, e.box(a, `MooringWinch.${n}.Skid`, [c, r, t + 0.32], [2.8, 3.1, 0.64], "dark_steel"), e.rod(a, `MooringWinch.${n}.Drum`, [c, r - 1, t + 1.5], [c, r + 1, t + 1.5], 0.9, "pipe_blue");
        for (const u of [-1, 1]) e.rod(a, `MooringWinch.${n}.Flange.${u}`, [c, r + u - 0.07, t + 1.5], [c, r + u + 0.07, t + 1.5], 1.13, "pipe_blue");
        for (let u = 0; u < 7; u++) e.rod(a, `MooringWinch.${n}.RopeWrap.${u}`, [c, r - 0.8 + u * 0.26 - 0.04, t + 1.5], [c, r - 0.8 + u * 0.26 + 0.04, t + 1.5], 0.92, "steel");
        e.box(a, `MooringWinch.${n}.Fairlead`, [c, o * 38.6, t + 0.4], [1.7, 0.65, 0.65], "dark_steel"), e.rod(a, `MooringWinch.${n}.FixedWire`, [c, r + o, t + 1.5], [c, o * 38.6, t + 0.6], 0.065, "dark_steel", void 0, 6);
      }
}
function S0(e, t, a, n, i, o = "steel") {
  for (let l = 0; l < n.length - 1; l++)
    e.rod(t, `${a}.tube.${l}`, n[l], n[l + 1], i, o), l > 0 && e.sphere(t, `${a}.elbow.${l}`, n[l], [i, i, i], o, void 0, 12);
  for (let l = 0; l < n.length - 2; l++) {
    const c = new R.Vector3(n[l + 2][0] - n[l + 1][0], n[l + 2][1] - n[l + 1][1], n[l + 2][2] - n[l + 1][2]).normalize(), r = new R.Vector3(...n[l + 1]).addScaledVector(c, 0.32), u = r.clone().addScaledVector(c, 0.09);
    e.rod(t, `${a}.flange.${l}`, [r.x, r.y, r.z], [u.x, u.y, u.z], i * 1.5, "steel");
  }
}
function F2(e, t, a, n, i) {
  const [o, l, c] = n, [r, u, s] = i;
  e.box(t, `${a}.Skid`, [o, l, c + 0.22], [r + 0.45, u + 0.35, 0.44], "dark_steel"), e.box(t, `${a}.Cabinet`, [o, l, c + s / 2 + 0.35], [r, u, s], "cream");
  for (const _ of [-1, 1]) {
    const m = l + _ * (u / 2 + 0.02);
    e.box(t, `${a}.AccessPanel.${_}`, [o, m, c + s / 2 + 0.35], [r - 0.25, 0.06, s - 0.28], "white");
    const d = Math.max(3, Math.floor(r));
    for (let h = 0; h < d; h++) {
      const p = o - r * 0.4 + h * r * 0.8 / Math.max(1, d - 1);
      e.box(t, `${a}.PanelSeam.${_}.${h}`, [p, m + _ * 0.04, c + s / 2 + 0.35], [0.025, 0.025, s - 0.45], "dark_steel"), e.box(t, `${a}.PanelHandle.${_}.${h}`, [p + 0.16, m + _ * 0.09, c + s * 0.6], [0.035, 0.065, 0.28], "steel");
    }
  }
  e.box(t, `${a}.Louver`, [o + r / 2 + 0.025, l, c + s * 0.6], [0.055, u * 0.75, s * 0.55], "dark_steel");
  for (let _ = 0; _ < 8; _++) e.box(t, `${a}.LouverFin.${_}`, [o + r / 2 + 0.09, l, c + 0.7 + _ * s * 0.055], [0.13, u * 0.77, 0.055], "steel");
  [o - r * 0.28, o + r * 0.28].forEach((_, m) => {
    e.rod(t, `${a}.RoofVent.${m}`, [_, l, c + s + 0.35], [_, l, c + s + 0.75], 0.38, "steel"), e.rod(t, `${a}.VentCap.${m}`, [_, l, c + s + 0.72], [_, l, c + s + 0.79], 0.5, "dark_steel");
  });
}
function H2(e) {
  const t = e.deck;
  let a = "process_pipe_rack";
  [
    [-26, -14, [9, 4.5, 3.5]],
    [-37, 12, [4, 7, 4.8]],
    [-13, 27, [5, 6, 3]],
    [7, 15, [4, 5, 3.2]]
  ].forEach(([o, l, c], r) => F2(e, a, `ServiceModule.${r}`, [o, l, t], c)), [-9, -3, 3].forEach((o, l) => {
    e.box(a, `Pump.${l}.Bed`, [o, 30, t + 0.4], [4.4, 3.7, 0.8], "dark_steel"), e.rod(a, `Pump.${l}.Motor`, [o - 1.4, 30 - 0.8, t + 1.45], [o + 0.2, 30 - 0.8, t + 1.45], 0.67, "pipe_blue"), e.rod(a, `Pump.${l}.PumpBody`, [o + 0.35, 30 - 0.8, t + 1.45], [o + 1.6, 30 - 0.8, t + 1.45], 0.52, "steel"), e.box(a, `Pump.${l}.Gearbox`, [o + 0.5, 30 + 0.8, t + 1.4], [1.6, 1.3, 1.7], "pipe_blue");
    for (let r = 0; r < 8; r++) e.rod(a, `Pump.${l}.CoolingFin.${r}`, [o - 1.25 + r * 0.17, 30 - 0.8, t + 1.45], [o - 1.2 + r * 0.17, 30 - 0.8, t + 1.45], 0.71, "pipe_blue");
    S0(e, a, `Pump.${l}.Delivery`, [[o + 1.5, 30 - 0.8, t + 1.5], [o + 1.5, 28, t + 1.5], [o + 1.5, 28, t + 3.2]], 0.22, "steel"), p0(e, a, `Pump.${l}.Valve`, [o + 1.5, 28, t + 3.35], 0.31);
  });
  for (const o of [-1, 1]) {
    const l = o < 0 ? -25.1 : 29.5, c = o < 0 ? -26.9 : 33.5;
    [0.17, 0.12, 0.085].forEach((u, s) => {
      const _ = l + o * s * 0.4, m = t + 1.1 + s * 0.36, d = c + o * s * 0.4;
      S0(e, a, `ServiceHeader.${o}.${s}`, [[-34, _, m], [-21, _, m], [-18, d, m], [-6, d, m], [8, d, m]], u, s === 0 ? "pipe_blue" : "steel");
    }), [-32, -25, -18, -11, -4, 6].forEach((u, s) => {
      const _ = u < -21 ? l : c;
      e.box(a, `PipeSupport.${o}.${s}`, [u, _ + o * 0.65, t + 0.47], [0.16, 1.65, 0.85], "dark_steel");
    });
    const r = [
      new R.Vector3(-34, l + o * 0.72, t + 2.05),
      new R.Vector3(-21, l + o * 0.72, t + 2.05),
      new R.Vector3(-18, c + o * 0.72, t + 2.05),
      new R.Vector3(8, c + o * 0.72, t + 2.05)
    ];
    for (let u = 0; u < r.length - 1; u++) {
      const s = r[u], _ = r[u + 1], m = _.clone().sub(s).normalize(), d = s.clone().add(_).multiplyScalar(0.5);
      e.box(a, `CableTray.${o}.${u}`, [d.x, d.y, d.z], [_.distanceTo(s), 0.6, 0.14], "steel", void 0, O0([1, 0, 0], m));
      for (let h = 0; h < 3; h++) {
        const p = new R.Vector3(-m.y, m.x, 0).multiplyScalar(-0.19 + h * 0.19);
        p.z += 0.12, e.rod(a, `CableTrayWire.${o}.${u}.${h}`, [s.x + p.x, s.y + p.y, s.z + p.z], [_.x + p.x, _.y + p.y, _.z + p.z], 0.03, "rubber", void 0, 5);
      }
    }
  }
  a = "derrick";
  for (const o of [-25, -17]) {
    for (const l of [9.8, 20])
      e.box(a, `HandlingPortal.Foot.${o}.${l}`, [o, l, t + 0.22], [1.3, 1.3, 0.44], "steel"), e.box(a, `HandlingPortal.Leg.${o}.${l}`, [o, l, t + 5.2], [0.7, 0.7, 10.4], "derrick_red");
    e.box(a, `HandlingPortal.Head.${o}`, [o, 14.9, t + 10.5], [1, 11.6, 1.15], "derrick_red");
  }
  for (const o of [10, 20]) e.box(a, `HandlingPortal.Runway.${o}`, [-21, o, t + 11], [9.5, 0.65, 0.65], "dark_steel");
  e.box(a, "HandlingPortal.Trolley", [-22, 15, t + 11.3], [2.4, 5, 0.8], "safety_yellow"), e.rod(a, "HandlingPortal.ParkedWire", [-22, 15, t + 10.8], [-22, 15, t + 7], 0.055, "dark_steel", void 0, 6), e.box(a, "HandlingPortal.HookBlock", [-22, 15, t + 6.8], [0.7, 0.5, 1], "safety_yellow");
  const n = e.floor, i = (n - t) / 4;
  for (let o = 0; o < 4; o++) {
    const l = o % 2 === 0 ? -14 : -16, c = o % 2 === 0 ? 12 : 20, r = o % 2 === 0 ? 20 : 12, u = t + o * i, s = t + (o + 1) * i;
    e.stairs(a, `DrillAccess.Stair.${o}`, [l, c, u], [l, r, s], 1.18), e.box(a, `DrillAccess.Landing.${o}`, [-15, r, s - 0.1], [3.7, 1.7, 0.2], "steel"), e.rail(a, `DrillAccess.LandingGuard.${o}`, [[-16.8, r + 0.85, s], [-13.2, r + 0.85, s]], "safety_yellow", void 0, 1.1);
  }
  for (const o of [-16.6, -13.4]) for (const l of [11.7, 20.4]) e.rod(a, `DrillAccess.Column.${o}.${l}`, [o, l, t], [o, l, n], 0.15, "dark_steel", void 0, 8);
  e.box(a, "DrillAccess.TopBridge", [-13.4, 11.65, n - 0.12], [5.4, 1.3, 0.24], "steel"), e.rail(a, "DrillAccess.TopBridgeRail", [[-16, 12.3, n], [-10.8, 12.3, n]]);
  for (const o of [-1, 1]) {
    const l = o * 11.9, c = t + 10.5;
    e.box(a, `ProcessMezzanine.${o}`, [l, 0, c], [0.95, 18, 0.18], "steel"), e.rail(a, `ProcessMezzanine.Guard.${o}`, [[l + o * 0.55, -9, c + 0.09], [l + o * 0.55, 9, c + 0.09]]), [-6, 0, 6].forEach((r, u) => {
      e.box(a, `Mezzanine.Controller.${o}.${u}`, [l, r, c + 0.62], [0.48, 0.9, 1.05], "cream"), e.box(a, `Mezzanine.ControllerPanel.${o}.${u}`, [l + o * 0.255, r, c + 0.72], [0.02, 0.62, 0.42], "dark_steel");
    });
  }
  a = "deck_box", [[-38, -28], [-38, 26], [36, 32], [38, -34], [-10, -36], [-11, 35]].forEach(([o, l], c) => {
    e.rod(a, `DeckLamp.${c}.Pole`, [o, l, t], [o, l, t + 4.4], 0.065, "steel", void 0, 8), e.box(a, `DeckLamp.${c}.Housing`, [o, l, t + 4.4], [0.65, 0.32, 0.25], "dark_steel"), e.box(a, `DeckLamp.${c}.Lens`, [o, l - 0.17, t + 4.38], [0.55, 0.025, 0.15], "worklight");
  });
  for (const [o, l] of [[1, "nav_red"], [-1, "nav_green"]])
    e.rod(a, `Navigation.${o}.Stand`, [39, o * 38, t], [39, o * 38, t + 1.5], 0.06, "steel", void 0, 8), e.sphere(a, `Navigation.${o}.Light`, [39, o * 38, t + 1.6], [0.16, 0.16, 0.22], l, void 0, 12);
}
function V2(e) {
  const c = new o0(), r = new o0(), u = new o0(), s = new o0(), _ = e.deck, m = _ + e.p("accommodation_storeys") * e.p("accommodation_storey_height"), d = e.floor, h = d + e.p("derrick_height"), p = e.componentParent("accommodation"), b = e.componentParent("derrick");
  for (const [x, O] of [
    [21, -9],
    [27, -9],
    [33, -9],
    [27, 8],
    [33, 8]
  ]) {
    r.box([x, O, m + 0.17], [4.25, 3.22, 0.33], 2568503), r.box([x, O, m + 0.84], [3.96, 2.9, 1.18], 13949137);
    for (const P of [x - 0.94, x + 0.94]) {
      r.pipe([P, O, m + 1.42], [P, O, m + 1.65], 0.79, 7240576, 12), r.pipe([P, O, m + 1.65], [P, O, m + 1.69], 0.67, 2568503, 12);
      for (let $ = -2; $ <= 2; $++) u.box([P + 0.2 * $, O, m + 1.72], [0.045, 1.13, 0.05], 13949137);
    }
    for (let P = 0; P < 4; P++) u.box([x, O + 1.48, m + 0.52 + P * 0.214], [3.36, 0.076, 0.084], 7240576);
  }
  for (const x of [18.6, 35.4]) {
    r.box([x, 0.3, m + 0.29], [2.4, 6.5, 0.5], 7240576), r.pipe([x, 0, m + 0.5], [x, 0, m + 5.15], 0.18, 13949137, 8, 0.1), r.pipe([x, 0, m + 4.1], [x - 1.1, 0, m + 3], 0.07, 13949137), r.pipe([x - 1.85, 0, m + 4.88], [x + 1.85, 0, m + 4.88], 0.086, 13949137), r.box([x, 0, m + 5.4], [0.54, 2.2, 0.23], 2568503);
    for (const O of [-1.6, 1.6]) u.pipe([x + O, 0, m + 4.88], [x + O, 0, m + 7.36], 0.04, 2568503);
  }
  r.finish(p, "981.roof-plant"), u.finish(p, "981.roof-grilles", 2);
  const g = e.p("moonpool_length") * 0.5, D = e.p("moonpool_width") * 0.5;
  for (const x of [-1, 1]) {
    const O = (D + 1.46) * x;
    for (let P = -17; P <= 11; P += 4.5)
      c.box([P, O, _ + 0.23], [0.89, 1.24, 0.43], 7240576), c.box([P, O, _ + 2.64], [0.24, 0.34, 4.9], 11743265), c.box([P, O, _ + 5.08], [0.38, 2.6, 0.25], 13949137), c.pipe([P, O, _ + 3.75], [P + 1.2, O, _ + 5.12], 0.115, 11743265);
    c.box([-3.6, O, _ + 5.22], [28, 1.75, 0.22], 7240576);
    for (const P of [-0.8, 0.8]) {
      c.pipe([-17.5, O + P, _ + 6.3], [10.3, O + P, _ + 6.3], 0.066, 15249188);
      for (let $ = 0; $ < 14; $++)
        c.pipe([-17.4 + 2.1 * $, O + P, _ + 5.25], [-17.4 + 2.1 * $, O + P, _ + 6.3], 0.047, 15249188);
    }
    for (let P = 0; P < 3; P++) {
      const $ = O + x * (0.58 - P * 0.56), L = _ + 4.58 - P * 0.48, F = [3240832, 13949137, 11743265][P];
      s.path(
        [
          [-g - 1.1, $, _],
          [-g - 1.1, $, L - 1],
          [-g + 0.05, $, L],
          [11.7, $, L],
          [12.7, $, L + 1],
          [12.7, $, d - 1.12],
          [11.8, $, d - 0.16]
        ],
        0.193,
        F,
        8
      );
      for (let v = 0; v < 6; v++) {
        const A = -15.9 + 5.1 * v;
        s.pipe([A, $, L], [A + 0.16, $, L], 0.264, 2568503, 8);
      }
    }
    for (const P of [-34, -23, -11, 0, 11, 23, 34]) {
      const $ = x * (e.p("deck_width") / 2 + 0.25);
      c.box([P, $, _ - 3.3], [1.3, 0.48, 4.86], 2568503), c.box([P, $, _ - 1], [1.36, 0.54, 0.38], 15249188);
      for (const L of [-0.48, 0.48]) s.pipe([P + L, $, _ - 5.42], [P + L, $, _ - 0.88], 0.14, 7240576, 6);
    }
  }
  c.finish(e.componentParent("deck_box"), "981.catwalk-and-fenders"), s.finish(e.componentParent("process_pipe_rack"), "981.riser-pipeway", 1);
  const f = new o0(), y = L0(e.nodes.get("DerrickTopDriveTravel"));
  for (const x of [-1, 1])
    f.box([x * 0.93, 0, 0], [0.31, 1.3, 2.28], 15249188), f.pipe([x * 0.56, -0.53, 1.46], [x * 0.56, 0.53, 1.46], 0.39, 11743265, 12), f.pipe([x * 0.56, -0.6, 1.46], [x * 0.56, 0.6, 1.46], 0.135, 7240576, 8), f.path(
      [
        [x * 0.7, 0.85, -0.89],
        [x * 1.29, 1.18, 0.15],
        [x * 0.79, 0.95, 1.15]
      ],
      0.09,
      3240832
    );
  f.finish(y, "981.drive-shoes");
  const S = new o0();
  for (let x = 0; x < e.p("derrick_bays"); x++) {
    const O = x / e.p("derrick_bays"), P = d + (h - d) * O, $ = (e.p("derrick_base_width") * (1 - O) + e.p("derrick_crown_width") * O) / 2, L = [1, 2, 4, 5, 7].includes(x) ? 13949137 : 11743265;
    for (const F of [-1, 1]) {
      S.pipe([-$, F * $, P], [$, F * $, P], 0.142, L), S.pipe([F * $, -$, P], [F * $, $, P], 0.142, L);
      for (const v of [-1, 1]) S.box([F * $, v * $, P], [0.74, 0.74, 0.62], L);
    }
  }
  for (const x of [-1, 1])
    S.pipe([x * 1.66, 0, h], [x * 1.66, 0, h + 0.81], 0.19, 11743265), S.pipe([x * 1.38, -0.7, d], [x * 1.38, -0.7, h], 0.093, 2568503);
  S.finish(b, "981.crown-and-gussets");
}
function z2(e, t, a, n, i) {
  const o = X.motion, l = (X.animation_frames - 1) / X.fps, c = [];
  if (n) {
    const g = e.floor + e.p("derrick_height");
    [-0.58, 0.58].forEach((D, f) => {
      const y = e.empty(`DerrickSuspensionWire_${f}`, "derrick", [D, 0, g - 0.8], "Dynamic");
      e.rod("derrick", `Derrick.SuspensionWire.${f}`, [0, 0, 0], [0, 0, -1], 0.045, "dark_steel", y, 6), c.push(y);
    });
  }
  e.flush();
  const r = (g) => e.nodes.get(g), u = (g, D, f, y) => {
    const S = r(g.slew), x = r(g.boom), O = r(g.wire), P = r(g.hook), $ = Y(f);
    S.rotation.y = g.azimuth + D, x.rotation.x = -$;
    const L = new R.Vector3(g.boomLength * Math.cos($), 0, g.boomBaseZ + g.boomLength * Math.sin($));
    O.position.copy(L), O.scale.set(1, 1, y), P.position.set(L.x, L.y, L.z - y);
    for (const F of g.stays) {
      const v = r(F), A = L.clone().sub(v.position);
      v.quaternion.copy(C0(A, "Z")), v.scale.set(1, 1, A.length());
    }
  }, s = (g) => {
    if (!n) return;
    const D = r(n);
    D.position.y = g - 4;
    const f = e.floor + g + 1.75;
    for (const y of c)
      y.scale.z = Math.max(0.5, y.position.z - f);
  }, _ = (g, D, f) => {
    r(g.azimuthNode).rotation.y = D, r(g.spinNode).rotation.z = f;
  }, m = (g, D) => {
    const f = r(i[g]);
    f && (f.rotation.y = -Y(D));
  }, d = () => {
    t.forEach((g) => u(g, 0, g.initialLuffDeg, o.crane_hoist_length_m[0])), s(o.top_drive_travel_m[0]), a.forEach((g) => _(g, 0, 0)), i.forEach((g, D) => m(D, 0));
  }, h = (g) => {
    t.forEach((D) => {
      const f = D.componentId === "crane_port" ? g.cranePortSlewDeg : D.componentId === "crane_starboard" ? g.craneStarboardSlewDeg : 0, y = D.componentId === "crane_port" ? g.cranePortLuffDeg : D.componentId === "crane_starboard" ? g.craneStarboardLuffDeg : D.initialLuffDeg;
      u(D, Y(f), y, g.craneHoistLength);
    }), s(g.topDriveM), a.forEach((D) => _(D, Y(g.thrusterAzimuthDeg), 0)), i.forEach((D, f) => m(f, g.doorOpenDeg));
  }, p = [], b = (g, D) => {
    const f = B * (D / l), y = g.initialLuffDeg, S = g.boomLength > 20 ? o.crane_luff_range_deg[0] : y - 10, x = y - (y - S) * (0.5 - 0.5 * Math.cos(f)), [O, P] = o.crane_hoist_length_m, $ = O + (P - O) * (0.5 - 0.5 * Math.cos(f * 2));
    u(g, Y(o.crane_slew_amplitude_deg) * Math.sin(f), x, $);
  };
  return t.forEach((g) => {
    const D = g.componentId === "crane_port" ? "CranePortCycle" : g.componentId === "crane_starboard" ? "CraneStarboardCycle" : "CraneAuxiliaryCycle", f = g.componentId === "crane_port" ? "左舷主吊机联合循环" : g.componentId === "crane_starboard" ? "右舷主吊机联合循环" : "辅吊机联合循环";
    p.push({ id: D, label: f, duration: l, loop: !0, apply: (y) => b(g, y) });
  }), n && p.push({
    id: "TopDriveTravel",
    label: "顶驱上下行程与吊索伸缩",
    duration: l,
    loop: !0,
    apply: (g) => {
      const D = B * (g / l), [f, y] = o.top_drive_travel_m;
      s(f + (y - f) * (0.5 - 0.5 * Math.cos(D)));
    }
  }), i.forEach((g, D) => {
    p.push({
      id: `ServiceDoor${D + 1}`,
      label: `生活楼机舱门 ${D + 1} 开关`,
      duration: l,
      loop: !0,
      apply: (f) => {
        const y = B * (f / l);
        m(D, o.door_range_deg[1] * (0.5 - 0.5 * Math.cos(y)));
      }
    });
  }), a.forEach((g) => {
    const D = String(g.id).padStart(2, "0");
    p.push({
      id: `Thruster${D}Cycle`,
      label: `${D} 号全回转推进器摆转与转动`,
      duration: l,
      loop: !0,
      apply: (f) => {
        const y = B * (f / l);
        _(g, Y(o.thruster_azimuth_amplitude_deg) * Math.sin(y), B * f / o.thruster_spin_period_s);
      }
    });
  }), p.push({
    id: "all_cycles",
    label: "全船同步工况循环 (16s)",
    duration: l,
    loop: !0,
    apply: (g) => {
      const D = B * (g / l);
      t.forEach((S) => b(S, g));
      const [f, y] = o.top_drive_travel_m;
      s(f + (y - f) * (0.5 - 0.5 * Math.cos(D))), i.forEach((S, x) => m(x, o.door_range_deg[1] * (0.5 - 0.5 * Math.cos(D)))), a.forEach((S) => _(S, Y(o.thruster_azimuth_amplitude_deg) * Math.sin(D), B * g / o.thruster_spin_period_s));
    }
  }), { resetPose: d, applyControls: h, applyTopDrive: s, applyThruster: _, applyDoor: m, clips: p };
}
const x0 = [
  { id: "internal_propulsion_plant", label: "DP-3 冗余八机电站、高压柜与立柱母排", category: "propulsion", explode: [0, 10, 0] },
  { id: "internal_steering_drive", label: "8 台 4600kW L型全回转推进电机与舵机", category: "propulsion", explode: [0, -10, 0] },
  { id: "internal_drilling_eds_control", label: "井口防喷器 EDS 蓄能器与绞车电控", category: "weapon", explode: [0, 14, -8] },
  { id: "internal_sensors_controller", label: "Kongsberg DP-3 控台与冗余 MRU/声学参考", category: "sensor", explode: [0, 16, 12] },
  { id: "internal_control_wiring", label: "DP-3 三冗余光纤环网与应急总线", category: "detail", explode: [0, 12, 0] }
];
function W2(e, t, a, n) {
  const i = G0(), o = F0(e, t, x0), l = [], c = [];
  {
    const s = o.get("internal_propulsion_plant"), _ = 14.8;
    for (const m of [-1, 1]) {
      for (const d of [-1, 1]) {
        b0(s, [m * 24, _, d * 13.5], 4, 0.72, i), b0(s, [m * 14.5, _, d * 23], 4, 0.72, i);
        const h = m * 29.3, p = d * 29.3;
        H0(s, [h, _ + 0.4, p], [5.2, 3, 5.2], i, i.amber);
        for (const b of [-0.5, 0, 0.5])
          j(s, [h + b, _ - 1, p], [h + b, -14.2, p], 0.22, b === 0 ? i.amber : i.copper, void 0, 10);
      }
      j(s, [m * 29.25, -14.2, -46.4], [m * 29.25, -14.2, 46.4], 0.34, i.amber, void 0, 12);
    }
    j(s, [-29.3, _ + 1.5, 29.3], [29.3, _ + 1.5, 29.3], 0.28, i.amber, void 0, 10), j(s, [-29.3, _ + 1.5, -29.3], [29.3, _ + 1.5, -29.3], 0.28, i.amber, void 0, 10);
  }
  {
    const s = o.get("internal_steering_drive");
    for (const _ of a) {
      const m = n.get(_.azimuthNode), d = n.get(_.spinNode), h = V0(m, e) ?? new R.Vector3(_.yM, _.keelM, _.xM), { x: p, y: b, z: g } = h, D = p >= 0 ? 29.25 : -29.25;
      j(s, [D, -14.2, g], [p, -14.2, g], 0.2, i.copper, void 0, 8), j(s, [p, b - 0.05, g], [p, -16.8, g], 0.88, i.steel, 1.05, 18), j(s, [p, -16.8, g], [p, -13.6, g], 1.28, i.copper, void 0, 20), z0(s, [p, -17, g], 1.65, 1.1, 0.55, i.steel, 24);
      const f = new R.Group();
      f.name = `HYSY_INT_THR_${_.id}_AZ_PIVOT`, f.position.set(p, -16.8, g), s.add(f), s0(f, [0, 0.35, 0], [2.6, 0.45, 0.75], i.gold), l.push({ src: m, target: f });
      const y = new R.Group();
      y.name = `HYSY_INT_THR_${_.id}_SPIN_PIVOT`, y.position.set(0, 1.4, 0), f.add(y), j(y, [0, -1.6, 0], [0, 1.8, 0], 0.32, i.gold, void 0, 12), s0(y, [0, 1.85, 0], [1.4, 0.32, 0.32], i.teal), c.push({ src: d, target: y });
    }
  }
  {
    const s = o.get("internal_drilling_eds_control");
    s0(s, [11, 15.6, -8], [4.4, 3.2, 5.2], i.steel), s0(s, [11, 17.4, -8], [3.8, 0.5, 4.4], i.red);
    for (let _ = -1; _ <= 1; _++)
      j(s, [7.2, 14.2, -8 + _ * 1.4], [7.2, 17.6, -8 + _ * 1.4], 0.48, i.gold, void 0, 12);
    j(s, [7.2, 16.5, -8], [2.5, 18, -8], 0.25, i.red, void 0, 10);
  }
  const r = [-6, 23.5, 28], u = [0, 16.2, 0];
  {
    const s = o.get("internal_sensors_controller");
    W0(s, r, [5.6, 2.2, 3.2], i), Z0(s, u, 1.1, i);
    for (const _ of [-1, 1])
      s0(s, [_ * 29.25, -17.5, 0], [2, 1.4, 2.4], i.teal);
  }
  {
    const s = o.get("internal_control_wiring"), _ = 17.6, m = [
      [29.3, _, 29.3],
      [-29.3, _, 29.3],
      [-29.3, _, -29.3],
      [29.3, _, -29.3]
    ];
    for (let d = 0; d < 4; d++)
      j(s, m[d], m[(d + 1) % 4], 0.24, i.teal, void 0, 8);
    j(s, [r[0], r[1], r[2]], [r[0], _, 29.3], 0.22, i.teal, void 0, 8), j(s, [0, u[1] + 1.2, 0], [0, _, 29.3], 0.2, i.teal, void 0, 8), j(s, [11, 17.4, -8], [29.3, _, -8], 0.2, i.red, void 0, 8);
  }
  return U0(t, x0, o), {
    syncFromPivots() {
      for (const s of l)
        s.src && (s.target.rotation.y = s.src.rotation.y);
      for (const s of c)
        s.src && (s.target.rotation.y = s.src.rotation.z);
    }
  };
}
const A0 = {
  pontoon_port: "左舷下浮体",
  pontoon_starboard: "右舷下浮体",
  column_port_forward: "左前立柱",
  column_port_aft: "左后立柱",
  column_starboard_forward: "右前立柱",
  column_starboard_aft: "右后立柱",
  lower_cross_braces: "下横撑与通道",
  deck_box: "主甲板箱体与月池",
  derrick: "井架、钻台与顶驱",
  accommodation: "生活楼与雷达/救生门",
  helideck: "八边形直升机甲板",
  crane_port: "左舷重型吊机",
  crane_starboard: "右舷重型吊机",
  crane_auxiliary: "辅助吊机",
  thrusters: "水下 8 台全回转推进器",
  process_riser: "立管柱群与工艺橇块",
  process_pipe_rack: "甲板管架与泥浆泵组",
  lifeboat_1: "右前救生艇",
  lifeboat_2: "右后救生艇",
  lifeboat_3: "左前救生艇",
  lifeboat_4: "左后救生艇"
};
function Z2(e) {
  return e.startsWith("pontoon") || e.startsWith("column") || e === "lower_cross_braces" ? "hull" : e === "deck_box" ? "deck" : e === "derrick" || e === "accommodation" || e === "helideck" ? "superstructure" : e === "thrusters" ? "propulsion" : e.startsWith("crane") ? "weapon" : "detail";
}
function Y2(e) {
  const t = new R.Group();
  t.name = "HYSY981_PURE_CODE";
  const a = B0("HYSY981_CONTRACT_FRAME");
  t.add(a);
  const n = new S2(a, e?.geometryTier);
  A2(n), O2(n);
  const { topDriveNode: i, doorNodes: o } = R2(n), l = I2(n), c = T2(n);
  C2(n), G2(n), H2(n), V2(n);
  const r = z2(n, l, c, i, o);
  r.resetPose(), t.updateMatrixWorld(!0);
  const u = new Y0(), s = /* @__PURE__ */ new Map();
  n.root.traverse((v) => {
    const A = v.userData?.componentId;
    if (A && (v.parent === n.fixed || v.parent === n.dynamic || v.parent === n.interaction)) {
      let T = s.get(A);
      T || (T = [], s.set(A, T)), T.push(v);
    }
  });
  const _ = new R.Matrix4().copy(a.matrixWorld).invert();
  for (const [v, A] of s.entries()) {
    const T = new R.Box3();
    for (const G of A) T.expandByObject(G);
    const W = T.isEmpty() ? new R.Vector3() : T.getCenter(new R.Vector3()).applyMatrix4(_), Z = Z2(v), k = Z === "hull" ? [W.x * 0.15, W.y * 0.45, Math.max(-2, W.z * 0.1)] : Z === "propulsion" ? [0, 0, -5] : Z === "deck" ? [0, 0, 2] : [W.x * 0.25, W.y * 0.25, 6 + Math.max(0, W.z - n.deck) * 0.3];
    A.forEach((G, z) => {
      const w = z === 0 ? v : `${v}@${G.name}`, I = z === 0 ? A0[v] ?? v : `${A0[v] ?? v}（${G.name}）`, C = G.parent ? G.parent.getWorldQuaternion(new R.Quaternion()).invert().multiply(a.getWorldQuaternion(new R.Quaternion())) : new R.Quaternion(), V = new R.Vector3(...k).applyQuaternion(C);
      u.register(w, I, Z, G, [V.x, V.y, V.z]);
    });
  }
  const m = e?.includeTeachingInternals ? W2(t, u, c, n.nodes) : null, d = {
    cranePortSlewDeg: 0,
    cranePortLuffDeg: 70,
    craneStarboardSlewDeg: 0,
    craneStarboardLuffDeg: 70,
    craneHoistLength: X.motion.crane_hoist_length_m[0],
    topDriveM: X.motion.top_drive_travel_m[0],
    thrusterAzimuthDeg: 0,
    doorOpenDeg: 0
  }, h = [
    { id: "cranePortSlewDeg", label: "左舷吊机回转", min: -30, max: 30, step: 1, defaultValue: 0, unit: "°" },
    { id: "cranePortLuffDeg", label: "左舷吊机变幅", min: 52, max: 70, step: 1, defaultValue: 70, unit: "°" },
    { id: "craneStarboardSlewDeg", label: "右舷吊机回转", min: -30, max: 30, step: 1, defaultValue: 0, unit: "°" },
    { id: "craneStarboardLuffDeg", label: "右舷吊机变幅", min: 52, max: 70, step: 1, defaultValue: 70, unit: "°" },
    { id: "craneHoistLength", label: "吊机吊钩放绳", min: 7, max: 14, step: 0.2, defaultValue: 7, unit: "m" },
    { id: "topDriveM", label: "井架顶驱行程", min: 4, max: 22, step: 0.5, defaultValue: 4, unit: "m" },
    { id: "thrusterAzimuthDeg", label: "全回转推进器舵角", min: -45, max: 45, step: 1, defaultValue: 0, unit: "°" },
    { id: "doorOpenDeg", label: "生活楼机舱门开度", min: 0, max: 92, step: 2, defaultValue: 0, unit: "°" }
  ], p = { ...d }, b = new k0(p, () => {
    r.resetPose(), m?.syncFromPivots();
  });
  for (const v of r.clips) b.register(v);
  b.register({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (v) => u.setExplode(0.5 - 0.5 * Math.cos(v / 8 * Math.PI * 2))
  });
  const g = (v, A) => {
    v in d && (d[v] = A, p[v] = A, r.applyControls(d), m?.syncFromPivots());
  }, D = c.map((v) => ({
    id: `Thruster_${v.id}`,
    label: `${String(v.id).padStart(2, "0")} 号全回转推进器`,
    side: "thruster",
    kind: "thruster",
    thrusterId: v.id,
    nodeName: v.spinNode,
    positionSceneM: [v.yM, v.keelM - v.depthM, v.xM],
    shaftAxisScene: [0, 0, 1],
    diameterM: v.diameterM,
    immersionM: Math.max(0.5, -(v.keelM - v.depthM)),
    azimuthPivotSceneM: [v.yM, v.keelM, v.xM],
    azimuthAxisScene: [0, 1, 0],
    designRpm: 140
  })), f = /* @__PURE__ */ new Map(), y = /* @__PURE__ */ new Map(), S = /* @__PURE__ */ new Map(), x = /* @__PURE__ */ new Map(), O = (v, A) => {
    const T = n.nodes.get(v.azimuthNode);
    if (!T) return;
    if (!S.has(v.id)) {
      const Z = [];
      T.traverse((k) => {
        const G = k;
        if (!G.isMesh || !G.material) return;
        const z = (Array.isArray(G.material) ? G.material : [G.material]).map((w) => {
          const I = w.clone();
          if ("emissive" in I) {
            const C = I;
            x.set(C, { color: C.emissive.getHex(), intensity: C.emissiveIntensity }), Z.push(C);
          }
          return I;
        });
        G.material = Array.isArray(G.material) ? z : z[0];
      }), S.set(v.id, Z);
    }
    const W = S.get(v.id) ?? [];
    for (const Z of W)
      if (A)
        Z.emissive.setHex(16726815), Z.emissiveIntensity = 0.85;
      else {
        const k = x.get(Z);
        k && (Z.emissive.setHex(k.color), Z.emissiveIntensity = k.intensity);
      }
  }, P = (v) => {
    const A = typeof v.dtSec == "number" && Number.isFinite(v.dtSec) ? Math.max(0, v.dtSec) : 0, T = v.advancing !== !1, W = new Set(v.faultThrusterIds ?? []);
    if (v.faultThrusterIds !== void 0)
      for (const G of c) {
        const z = W.has(G.id);
        z !== (y.get(G.id) ?? !1) && (y.set(G.id, z), O(G, z));
      }
    if (Array.isArray(v.thrusters) && v.thrusters.length > 0)
      for (const G of v.thrusters) {
        const z = c.find((C) => C.id === G.id);
        if (!z) continue;
        const w = W.has(z.id) ? 0 : G.rpm, I = T && A > 0 ? (f.get(z.id) ?? 0) + w * (B / 60) * A : f.get(z.id) ?? 0;
        f.set(z.id, I), r.applyThruster(z, Y(G.azimuthDeg), I);
      }
    else if (v.rudderDeg !== void 0 || v.propRpm !== void 0 || v.speedMps !== void 0 || T && A > 0) {
      const G = v.rudderDeg ?? d.thrusterAzimuthDeg, z = v.propRpm ?? (typeof v.speedMps == "number" ? v.speedMps * 18 : 60);
      for (const w of c) {
        const I = W.has(w.id) ? 0 : z, C = T && A > 0 ? (f.get(w.id) ?? 0) + I * (B / 60) * A : f.get(w.id) ?? 0;
        f.set(w.id, C), r.applyThruster(w, Y(G), C);
      }
    }
    const [Z, k] = X.motion.top_drive_travel_m;
    v.edsActive === !0 ? r.applyTopDrive(k) : typeof v.topDriveTravelM == "number" && Number.isFinite(v.topDriveTravelM) && r.applyTopDrive(Math.max(Z, Math.min(k, v.topDriveTravelM))), m?.syncFromPivots();
  }, $ = X0({
    root: t,
    registry: u,
    propulsionAnchors: D,
    channels: [
      "cranePortSlewDeg",
      "cranePortLuffDeg",
      "craneStarboardSlewDeg",
      "craneStarboardLuffDeg",
      "craneHoistLength",
      "topDriveM",
      "thrusterAzimuthDeg",
      "doorOpenDeg",
      "edsActive"
    ],
    onChannel: (v, A) => v === "edsActive" ? (P({ edsActive: A > 0 }), !0) : v in d ? (g(v, A), !0) : !1,
    onTelemetry: P
  });
  e?.qualityTier && $.setQualityTier(e.qualityTier);
  const F = {
    metadata: {
      shipId: "hysy981-blender",
      title: "海洋石油981",
      loaM: 114.07,
      beamM: 89,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: t,
    registry: u,
    animator: b,
    rig: $,
    propulsionAnchors: D,
    controls: h,
    controlValues: p,
    setControl: g,
    setExplode: (v) => u.setExplode(v),
    exportGLB: () => j0(F),
    dispose: () => {
      q0(t, [n.mats]);
    }
  };
  return F;
}
export {
  Y2 as createPureHysy981Ship
};
