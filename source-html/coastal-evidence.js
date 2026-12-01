(() => {
  const hydro = window.ATLAS_HYDRO30;
  if (!hydro) return;

  const sources = [
    {
      id: 'COAST-LINGDING-ZK19',
      n: '伶仃洋 ZK19 岩芯（2019）',
      url: 'https://doi.org/10.1016/j.ecss.2019.04.002',
      evidence_scope: '湾中下切古河谷的底栖有孔虫、稳定碳同位素与地层年代。'
    },
    {
      id: 'COAST-LINGDING-ZH06',
      n: 'Yang 等 · 伶仃洋晚全新世沉积（2023）',
      url: 'https://doi.org/10.3389/feart.2022.1015697',
      evidence_scope: 'ZH05／ZH06 岩芯，样点坐标及 ZH06 年代模型见图 1 和表 1。'
    },
    {
      id: 'COAST-GANGXI-2021',
      n: '苏北平原冈西剖面 · 年代与硅藻（2021）',
      url: 'https://doi.org/10.1016/j.palaeo.2021.110405',
      evidence_scope: '5 m 沉积剖面及采样坐标，基于 AMS ¹⁴C、光释光、粒度和硅藻。'
    },
    {
      id: 'COAST-GANGXI-2023',
      n: '江淮东部地貌演化 · 冈西 GX2 孢粉（2023）',
      url: 'https://doi.org/10.3390/land12010156',
      evidence_scope: '冈西沉积地点在约 3800–300 cal BP 间总体为湿润平原。'
    },
    {
      id: 'COAST-QINGLIANGANG',
      n: '殷建吉等 · 青莲岗孢粉与硅藻（2019）',
      url: 'https://html.rhhz.net/DSJYJ/20190117.htm',
      evidence_scope: '实地考古剖面、地层年代、孢粉及硅藻，详见原文图 1。'
    },
    {
      id: 'COAST-JIANGSU-1128',
      n: '张忍顺 · 苏北黄河三角洲与滨海平原（1984）',
      url: 'https://doi.org/10.11821/xb198402005',
      evidence_scope: '历史文献和野外调查区分较早堡岛海岸与 1128 年后黄河泥质三角洲发展。'
    },
    {
      id: 'WEI-CHGIS-V6',
      n: '复旦大学与哈佛大学 · 中国历史地理信息系统',
      url: 'https://chgis.fas.harvard.edu/data/chgis/v6/',
      evidence_scope: '政区与地名应按起讫年代检索；数据时代与 497 年场景分开标记。'
    },
    {
      id: 'WEI-SJZ-ZHANG',
      n: '《水经注》卷十 · 浊漳水与洨水',
      url: 'https://ctext.org/shui-jing-zhu/10/zhs',
      evidence_scope: '记载洨水、百尺沟、泜湖与阳縻渊的相对关系。'
    }
  ];

  const features = [
    {
      id: 'lingding-zk19',
      n: '伶仃洋 · ZK19 岩芯',
      c: [113 + 41.9147 / 60, 22 + 20.9302 / 60],
      span: 0.29,
      period: '全新世沉积记录',
      note: '湾中下切古河谷岩芯提供珠江口沉积环境的实地记录。研究以底栖有孔虫和稳定碳同位素约束古环境演化。',
      location_note: '标记为论文报告的采样点，水深 5 m 为现代采样条件。',
      evidence_limit: '单点相带可约束河口环境。沿岸同时期的潮位、位置和整个陆海分界仍需更多钻孔及地貌资料。',
      sources: ['COAST-LINGDING-ZK19']
    },
    {
      id: 'lingding-zh06',
      n: '伶仃洋 · ZH05／ZH06 岩芯',
      c: [113.64, 22.39],
      span: 0.27,
      period: '约 2100 年沉积序列',
      note: '伶仃洋潮流与陆源供给共同影响沉积。ZH06 的年龄模型包含约 1.44 和 1.55 千年两个深度控制点，两者在年代上跨过 497 年。',
      location_note: '标记沿用论文将两支岩芯合报的坐标。',
      evidence_limit: '年龄基于磁学匹配并受再沉积及测年限制。该序列约束沉积过程，无法直接绘出 497 年岸线。',
      sources: ['COAST-LINGDING-ZH06']
    },
    {
      id: 'jiangsu-gangxi',
      n: '苏北建湖 · 冈西剖面',
      c: [119 + 54 / 60 + 0.662 / 3600, 33 + 30 / 60 + 56.907 / 3600],
      span: 0.53,
      period: '全新世潮滩至湿润平原',
      note: '硅藻、孢粉和定年资料共同记录岸向环境变化。GX2 在约 3800–300 cal BP 的陆地扩展阶段仍属湿润平原，可约束 497 年场景的内侧低地环境。',
      location_note: '标记采用 2021 年研究报告的冈西采样剖面坐标。GX2 研究提供同区环境对照。',
      evidence_limit: '冈西淡水湿地、早期堡岛海岸及 1128 年后黄河堆积平原的形成期各异。晚期滩地不回绘到 497 年。',
      sources: ['COAST-GANGXI-2021', 'COAST-GANGXI-2023', 'COAST-JIANGSU-1128']
    },
    {
      id: 'jiangsu-qingliangang',
      n: '苏北淮安 · 青莲岗考古剖面',
      c: [119 + 16.966 / 60, 33 + 43.099 / 60],
      span: 0.39,
      period: '考古剖面与沉积记录',
      note: '青莲岗遗址位于里下河平原、古淮河南岸附近。孢粉、硅藻与 AMS ¹⁴C 资料提供内陆湿地发展和人类活动的对照。',
      evidence_limit: '剖面是一处内陆参照点。海侵范围与河口岸线需要多点对照。',
      sources: ['COAST-QINGLIANGANG']
    }
  ].map(feature => ({...feature, kind: 'coast', era: 'evidence'}));

  hydro.sources.push(...sources);
  hydro.features.push(...features);

  // A textual relationship can be catalogued without assigning a false location.
  hydro.features.push({
    id: 'wei-zhang-xiao-text',
    n: '北魏水系文献 · 漳水、洨水及相邻陂泽',
    kind: 'river',
    era: 'historical',
    period: '北魏郦道元记载',
    note: '《水经注》卷十记漳水各支与洨水分支，又记百尺沟、泜湖及阳縻渊。按相对连通关系阅读，可对照同一时期的州、郡、县建置。',
    evidence_limit: '古今河名和流向会变化。此条保留文字线索，待确定古址与古河道后再绘入地图。',
    sources: ['WEI-SJZ-ZHANG', 'WEI-CHGIS-V6']
  });
})();
