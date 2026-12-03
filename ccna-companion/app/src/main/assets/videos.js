// Curated topic-only video groups from Jeremy's IT Lab's public v1.1 playlist.
// Video IDs and titles verified against the 126-entry playlist on 2026-12-02.
const TOPIC_VIDEOS = {
  'base-0': [{"id":"H8W9oMNSuwo","title":"Free CCNA | Network Devices | Day 1 | CCNA 200-301 Complete Course","kind":"lesson"}], // network-devices
  'base-1': [{"id":"ieTH5lVhNaY","title":"Free CCNA | Interfaces and Cables | Day 2 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"K6Qt23sY68Y","title":"Free CCNA | Connecting Devices | Day 2 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // interfaces-cables
  'base-2': [{"id":"yM-XNq9ADlI","title":"How the TCP/IP Model Actually Works | CCNA Day 3","kind":"lesson"},{"id":"7nmYoL0t2tU","title":"Free CCNA | OSI Model | Day 3 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // osi-model
  'base-3': [{"id":"IYbtai7Nu2g","title":"Free CCNA | Intro to the CLI | Day 4 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"SDocmq1c05s","title":"Free CCNA | Basic Device Security | Day 4 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // intro-cli
  'base-4': [{"id":"u2n762WG0Vo","title":"Free CCNA | Ethernet LAN Switching (Part 1) | Day 5 | CCNA 200-301 Complete Course","kind":"lesson"}], // ethernet-lan-1
  'base-5': [{"id":"5q1pqdmdPjo","title":"Free CCNA | Ethernet LAN Switching (Part 2) | Day 6 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"Ig0dSaOQDI8","title":"Free CCNA | Analyzing Ethernet Switching | Day 6 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ethernet-lan-2
  'base-6': [{"id":"3ROdsfEUuhs","title":"Free CCNA | IPv4 Addressing (Part 1) | Day 7 | CCNA 200-301 Complete Course","kind":"lesson"}], // ipv4-1
  'base-7': [{"id":"FiAatRd84XI","title":"Free CCNA | IPv4 Addressing (Part 2) | Day 8 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"e1jbvyMeS5I","title":"Free CCNA | Configuring IP Addresses | Day 8 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ipv4-2
  'base-8': [{"id":"cCqluocfQe0","title":"Free CCNA | Switch Interfaces | Day 9 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"rzDb5DoBKRk","title":"Free CCNA | Configuring Interfaces | Day 9 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // switch-interfaces
  'base-9': [{"id":"aQB22y4liXA","title":"Free CCNA | IPv4 Header | Day 10 | CCNA 200-301 Complete Course","kind":"lesson"}], // ipv4-header
  'base-10': [{"id":"aHwAm8GYbn8","title":"Free CCNA | Routing Fundamentals | Day 11 (part 1) | CCNA 200-301 Complete Course","kind":"lesson"}], // routing-fundamentals
  'base-11': [{"id":"YCv4-_sMvYE","title":"Free CCNA | Static Routing | Day 11 (part 2) | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"XHxOtIav2k8","title":"Free CCNA | Configuring Static Routes | Day 11 Lab 1 | CCNA 200-301 Complete Course","kind":"lab"},{"id":"3z8YGEVFTiA","title":"Free CCNA | Troubleshooting Static Routes | Day 11 Lab 2 | CCNA 200-301 Complete Course","kind":"lab"}], // static-routing
  'base-12': [{"id":"4YrYV2io3as","title":"Free CCNA | The Life of a Packet | Day 12 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"bfsEqDeHbpI","title":"Free CCNA | Life of a Packet | Day 12 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // life-of-packet
  'base-13': [{"id":"bQ8sdpGQu8c","title":"Free CCNA | Subnetting (Part 1) | Day 13 | CCNA 200-301 Complete Course","kind":"lesson"}], // subnetting-1
  'base-14': [{"id":"IGhd-0di0Qo","title":"Free CCNA | Subnetting (Part 2) | Day 14 | CCNA 200-301 Complete Course","kind":"lesson"}], // subnetting-2
  'base-15': [{"id":"z-JqCedc9EI","title":"Free CCNA | Subnetting (Part 3 - VLSM) | Day 15 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"Rn_E1Qv8--I","title":"Free CCNA | Subnetting (VLSM) | Day 15 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // subnetting-vlsm
  'base-16': [{"id":"cjFzOnm6u1g","title":"Free CCNA | VLANs (Part 1) | Day 16 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"-tq7f3xtyLQ","title":"Free CCNA | VLANs (Part 1) | Day 16 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // vlan-1
  'base-17': [{"id":"Jl9OOzNaBDU","title":"Free CCNA | VLANs (Part 2) | Day 17 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"iRkFE_lpYgc","title":"Free CCNA | VLANs (Part 2) | Day 17 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // vlan-2
  'base-18': [{"id":"OkPB028l2eE","title":"Free CCNA | VLANs (Part 3) | Day 18 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"MQcCr3QW1vE","title":"Free CCNA | VLANs (Part 3) | Day 18 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // vlan-3
  'base-19': [{"id":"JtQV_0Sjszg","title":"Free CCNA | DTP/VTP | Day 19 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"ngTns2vF_44","title":"Free CCNA | DTP/VTP | Day 19 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // dtp-vtp
  'base-20': [{"id":"j-bK-EFt9cY","title":"Free CCNA | Spanning Tree Protocol (Part 1) | Day 20 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"Ev9gy7B5hx0","title":"Free CCNA | Analyzing STP | Day 20 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // stp-1
  'base-21': [{"id":"nWpldCc8msY","title":"Free CCNA | Spanning Tree Protocol (Part 2) | Day 21 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"zqzppl4LOwk","title":"PortFast (STP Toolkit) | CCNA 200-301 Day 21 (part 1)","kind":"lesson"},{"id":"jfC_AeJnuhY","title":"BPDU Guard & BPDU Filter (STP Toolkit) | CCNA 200-301 Day 21 (part 2)","kind":"lesson"},{"id":"2XE_PgkvSic","title":"Root Guard (STP Toolkit) | CCNA 200-301 Day 21 (part 3)","kind":"lesson"},{"id":"uJ5_Klha0ig","title":"Loop Guard (STP Toolkit) | CCNA 200-301 Day 21 (part 4)","kind":"lesson"},{"id":"5rpaeJNig2o","title":"Free CCNA | Configuring STP (PVST+) | Day 21 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // stp-2
  'base-22': [{"id":"EpazNsLlPps","title":"Free CCNA | Rapid Spanning Tree Protocol | Day 22 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"YG7r4XHy2JU","title":"Free CCNA | Rapid STP | Day 22 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // rstp
  'base-23': [{"id":"xuo69Joy_Nc","title":"Free CCNA | EtherChannel | Day 23 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"8gKF2fMMjA8","title":"Free CCNA | Configuring EtherChannel | Day 23 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // etherchannel
  'base-24': [{"id":"xSTgb8JLkvs","title":"Free CCNA | Dynamic Routing | Day 24 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"KuKC0G3LZc8","title":"Free CCNA | Floating Static Routes | Day 24 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // dynamic-routing
  'base-25': [{"id":"N8PiZDld6Zc","title":"Free CCNA | RIP & EIGRP | Day 25 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"ffnJ5oBIObY","title":"Free CCNA | Configuring EIGRP | Day 25 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // rip-eigrp
  'base-26': [{"id":"pvuaoJ9YzoI","title":"Free CCNA | OSPF Part 1 | Day 26 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"LeLRWjfylcs","title":"Free CCNA | Configuring OSPF (1) | Day 26 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ospf-1
  'base-27': [{"id":"VtzfTA21ht0","title":"Free CCNA | OSPF Part 2 | Day 27 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"UEyQW-EcnY8","title":"Free CCNA | Configuring OSPF (2) | Day 27 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ospf-2
  'base-28': [{"id":"3ew26ujkiDI","title":"Free CCNA | OSPF Part 3 | Day 28 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"Goekjm3bK5o","title":"Free CCNA | Configuring OSPF (3) | Day 28 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ospf-3
  'base-29': [{"id":"43WnpwQMolo","title":"Free CCNA | First Hop Redundancy Protocols | Day 29 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"uho5Z2nFhb8","title":"Free CCNA | Configuring HSRP | Day 29 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // fhrp
  'base-30': [{"id":"LIEACBqlntY","title":"Free CCNA | TCP & UDP | Day 30 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"pJKFahkqMU8","title":"Free CCNA | Wireshark Demo (TCP/UDP) | Day 30 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // tcp-udp
  'base-31': [{"id":"ZNuXyOXae5U","title":"Free CCNA | IPv6 Part 1 | Day 31 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"BdsIahtrWIA","title":"Free CCNA | Configuring IPv6 (Part 1) | Day 31 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ipv6-1
  'base-32': [{"id":"BrTMMOXFhDU","title":"Free CCNA | IPv6 Part 2 | Day 32 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"Zfhpd7dl6QI","title":"Free CCNA | Configuring IPv6 (Part 2) | Day 32 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ipv6-2
  'base-33': [{"id":"rwkHfsWQwy8","title":"Free CCNA | IPv6 Part 3 | Day 33 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"WSBEVFANMmc","title":"Free CCNA | Configuring IPv6 (Part 3) | Day 33 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ipv6-3
  'base-34': [{"id":"z023_eRUtSo","title":"Free CCNA | Standard ACLs | Day 34 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"sJ8PXmiAkvs","title":"Free CCNA | Standard ACLs | Day 34 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // standard-acl
  'base-35': [{"id":"dUttKY_CNXE","title":"Free CCNA | Extended ACLs | Day 35 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"1cuMzWBrEYs","title":"Free CCNA | Extended ACLs | Day 35 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // extended-acl
  'base-36': [{"id":"_hnMZBzXRRk","title":"Free CCNA | CDP & LLDP | Day 36 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"4s8qqL7R9W8","title":"Free CCNA | CDP & LLDP | Day 36 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // cdp-lldp
  'base-37': [{"id":"qGJaJx7OfUo","title":"Free CCNA | NTP | Day 37 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"Miys7Ft9wWI","title":"Free CCNA | NTP | Day 37 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ntp
  'base-38': [{"id":"4C6eeQes4cs","title":"Free CCNA | DNS | Day 38 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"7D_FapNrRUM","title":"Free CCNA | DNS | Day 38 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // dns
  'base-39': [{"id":"hzkleGAC2_Y","title":"Free CCNA | DHCP | Day 39 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"cgMsoIQB9Wk","title":"Free CCNA | DHCP | Day 39 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // dhcp
  'base-40': [{"id":"HXu0Ifj0oWU","title":"Free CCNA | SNMP | Day 40 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"v8WxIytUdS4","title":"Free CCNA | SNMP | Day 40 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // snmp
  'base-41': [{"id":"RaQPSKQ4J5A","title":"Free CCNA | Syslog | Day 41 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"-R_CYM6Wm-Y","title":"Free CCNA | Syslog | Day 41 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // syslog
  'base-42': [{"id":"AvgYqI2qSD4","title":"Free CCNA | SSH | Day 42 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"QnHq7iCOtTc","title":"Free CCNA | SSH | Day 42 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ssh
  'base-43': [{"id":"50hcfsoBf4Q","title":"Free CCNA | FTP & TFTP | Day 43 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"W9PLvA2wZ28","title":"Free CCNA | FTP & TFTP | Day 43 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // ftp-tftp
  'base-44': [{"id":"2TZCfTgopeg","title":"Free CCNA | NAT (Part 1) | Day 44 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"vir6n_NVZFw","title":"Free CCNA | Static NAT | Day 44 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // nat-static
  'base-45': [{"id":"kILDNs4KjYE","title":"Free CCNA | NAT (part 2) | Day 45 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"vNs1xxiwGJs","title":"Free CCNA | Dynamic NAT | Day 45 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // nat-dynamic
  'base-46': [{"id":"H6FKJMiiL6E","title":"Free CCNA | QoS (Part 1) | Day 46 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"kGX76QNIjsE","title":"Free CCNA | Voice VLANs | Day 46 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // qos-voice
  'base-47': [{"id":"4vurfhVjcMM","title":"Free CCNA | QoS (Part 2) | Day 47 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"63tD4t8189k","title":"Free CCNA | QoS | Day 47 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // qos
  'base-48': [{"id":"VvFuieyTTSw","title":"Free CCNA | Security Fundamentals | Day 48 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"EBs47-0ZD-A","title":"Free CCNA | Kali Linux Demo | Day 48 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // security-fundamentals
  'base-49': [{"id":"sHN3jOJIido","title":"Free CCNA | Port Security | Day 49 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"zZwhrxKeGj8","title":"Free CCNA | Port Security | Day 49 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // port-security
  'base-50': [{"id":"qYYeg2kz1yE","title":"Free CCNA | DHCP Snooping | Day 50 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"YMom_e545H4","title":"Free CCNA | DHCP Snooping | Day 50 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // dhcp-snooping
  'base-51': [{"id":"HwbTKaIvL6s","title":"Free CCNA | Dynamic ARP Inspection | Day 51 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"oLF2mbmYMAk","title":"Free CCNA | Dynamic ARP Inspection | Day 51 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // dai
  'base-52': [{"id":"PvyEcLhmNBk","title":"Free CCNA | LAN Architectures | Day 52 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"BgIEhyoETgU","title":"Free CCNA | STP & FHRP Synchronization | Day 52 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // lan-architectures
  'base-53': [{"id":"BW3fQgdf4-w","title":"Free CCNA | WAN Architectures | Day 53 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"_MMuU5viinM","title":"Free CCNA | GRE Tunnels | Day 53 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // wan-architectures
  'base-54': [{"id":"_S3greGajJA","title":"Free CCNA | Virtualization & Cloud | Day 54 (part 1) | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"swqADfQk2jM","title":"Free CCNA | Oracle VirtualBox | Day 54 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // virtualization-cloud
  'base-55': [{"id":"K731pAS22Aw","title":"Free CCNA | Containers | Day 54 (part 2) | CCNA 200-301 Complete Course","kind":"lesson"}], // virtualization-containers
  'base-56': [{"id":"Ge4644KUvh4","title":"Free CCNA | VRF | Day 54 (part 3) | CCNA 200-301 Complete Course","kind":"lesson"}], // virtualization-vrf
  'base-57': [{"id":"zuYiktLqNYQ","title":"Free CCNA | Wireless Fundamentals | Day 55 | CCNA 200-301 Complete Course","kind":"lesson"}], // wireless-fundamentals
  'base-58': [{"id":"uX1h0F6wpBY","title":"Free CCNA | Wireless Architectures | Day 56 | CCNA 200-301 Complete Course","kind":"lesson"}], // wireless-architectures
  'base-59': [{"id":"wHXKo9So5y8","title":"Free CCNA | Wireless Security | Day 57 | CCNA 200-301 Complete Course","kind":"lesson"}], // wireless-security
  'base-60': [{"id":"r9o6GFI87go","title":"Free CCNA | Wireless Configuration | Day 58 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"Il8ev78fcqw","title":"Free CCNA | Wireless LANs | Day 58 Lab | CCNA 200-301 Complete Course","kind":"lab"}], // wireless-config
  'base-61': [{"id":"4tsBgMCPVuc","title":"Intro to Network Automation | CCNA 200-301 Day 59 (part 1)","kind":"lesson"}], // network-automation
  'base-62': [{"id":"nohde2-QNJ4","title":"Free CCNA | JSON, XML, & YAML | Day 60 | CCNA 200-301 Complete Course","kind":"lesson"}], // json-xml-yaml
  'base-63': [{"id":"Luei0p-2h10","title":"Free CCNA | REST APIs | Day 61 | CCNA 200-301 Complete Course","kind":"lesson"},{"id":"bmqr_xpt6sc","title":"REST API Authentication | CCNA 200-301 Day 61 (part 2)","kind":"lesson"}], // rest-apis
  'base-64': [{"id":"7HhWCeXDTpA","title":"Free CCNA | Software-Defined Networking | Day 62 | CCNA 200-301 Complete Course","kind":"lesson"}], // sdn
  'base-65': [{"id":"Kog9gHTjALI","title":"Free CCNA | Ansible, Puppet, & Chef | Day 63 (part 1) | CCNA 200-301 Complete Course","kind":"lesson"}], // ansible-puppet-chef
  'base-66': [{"id":"2p7-MluKAgE","title":"Complete Network Configuration // CCNA Mega Lab! / OSPF, VLANs, STP, DHCP, Security, Wireless + more","kind":"lab"}], // ccna-cheatsheet
};

// CCNA v2.0 additions: direct topic videos from sources outside the v1.1 playlist.
// The Cisco entries are official Learn with Cisco lessons. Other lessons are
// short supplements; limitations observed in the public captions are noted.
const V2_TOPIC_VIDEOS = {
  'v2-cables': [
    {id:'BwY6hxx5kow',title:'Interface and cable issues: duplex, errors and pinouts',source:'DevOps Simplified',kind:'lesson',noteBn:'Interface/cable troubleshooting ও pinout আছে; distance ও optical signal level-এর পূর্ণ কভারেজ যাচাই হয়নি।',noteEn:'Covers interface/cable troubleshooting and pinouts; full coverage of distance and optical signal levels has not been verified.'}
  ],
  'v2-client': [
    {id:'KpUiMi3YwOk',title:'IPv4 addressing, subnetting and common ping mistakes',source:'DevOps Simplified',kind:'lesson',noteBn:'Addressing ও সাধারণ ping সমস্যার পাঠ; সম্পূর্ণ troubleshooting lab যাচাই হয়নি।',noteEn:'Covers addressing and common ping mistakes; a full troubleshooting lab has not been verified.'},
    {id:'LGh87I6N00Y',title:'IPv6 addressing, prefixes and SLAAC lab',source:'DevOps Simplified',kind:'lesson',noteBn:'Addressing ও prefix-এর ল্যাব আছে; সম্পূর্ণ troubleshooting কভারেজ যাচাই হয়নি।',noteEn:'Includes addressing and prefix labs; full troubleshooting coverage has not been verified.'},
    {id:'RaEYyTldIyI',title:'Wireless principles and interference',source:'DevOps Simplified',kind:'lesson',noteBn:'শিরোনাম ও বিবরণ মিলেছে; পুরো পাঠ যাচাই হয়নি।',noteEn:'Title and description match; the full lesson has not been reviewed.'},
    {id:'BYOiZrh5ZpQ',title:'Troubleshoot wired and wireless clients',source:'DevOps Simplified',kind:'lab',noteBn:'মূল ল্যাবটি Windows/Packet Tracer-এ; macOS ও Linux কমান্ড ব্যাখ্যা করা হয়েছে।',noteEn:'The main lab uses Windows/Packet Tracer; macOS and Linux commands are explained.'},
    {id:'e6jAsHYPKAU',title:'Client networking on Windows, Mac and Linux',source:'Learn with Cisco',kind:'lesson'}
  ],
  'v2-dhcp': [
    {id:'am4CDsXle3w',title:'DHCPv4 client, server and relay troubleshooting lab',source:'DevOps Simplified',kind:'lab'}
  ],
  'v2-operations': [
    {id:'YTQzxibUVFs',title:'Validate topology with CDP and LLDP',source:'DevOps Simplified',kind:'lab'},
    {id:'sjjVHcsaob0',title:'Troubleshoot with logs, ping, traceroute and packet captures',source:'DevOps Simplified',kind:'lab'}
  ],
  'v2-rstp': [
    {id:'kFbhGMOkfZQ',title:'Rapid PVST+, PortFast and spanning-tree guards',source:'DevOps Simplified',kind:'lab',noteBn:'BPDU ও root guard-এর ল্যাব আছে; loop guard শুধু ব্যাখ্যা করা হয়েছে।',noteEn:'BPDU and root guard have lab examples; loop guard is explained without a lab.'}
  ],
  'v2-ospf3': [
    {id:'KU0tIALrj9M',title:'OSPFv3 Unlocked: Routing the IPv6 Way',source:'Learn with Cisco',kind:'lesson'}
  ],
  'v2-fhrp': [
    {id:'GBCoF7do2FU',title:'Interpret HSRP and VRRP operational status',source:'DevOps Simplified',kind:'lab',noteBn:'HSRP-এর ল্যাব আছে; VRRP মূলত ব্যাখ্যা করা হয়েছে।',noteEn:'HSRP has a lab; VRRP is mainly explained.'}
  ],
  'v2-aaa': [
    {id:'guUAb4_ee6w',title:'Configure TACACS+ and RADIUS AAA clients',source:'DevOps Simplified',kind:'lab'},
    {id:'rQJV372ldz0',title:'Managing Network Access with AAA',source:'Learn with Cisco',kind:'lesson'}
  ],
  'v2-transfer': [
    {id:'gzHwUFnqsvM',title:'Modern Secure File Transfers and Device Administration',source:'Learn with Cisco',kind:'lesson'},
    {id:'VMeMwttgX1s',title:'Transfer configurations and software with SCP and SFTP',source:'DevOps Simplified',kind:'lab',noteBn:'SCP-এর ল্যাব আছে; SFTP মূলত ব্যাখ্যা করা হয়েছে।',noteEn:'SCP has a lab; SFTP is mainly explained.'}
  ],
  'v2-dns': [
    {id:'gdL-0Hkcmpk',title:'Diagnose A, AAAA, CNAME, MX, NS and PTR records',source:'DevOps Simplified',kind:'lab',noteBn:'A ও CNAME-এর উদাহরণ আছে; MX ও PTR-এর ল্যাব নেই।',noteEn:'A and CNAME have examples; MX and PTR do not have labs.'}
  ],
  'v2-layer2': [
    {id:'rjVC1EheGh0',title:'Storm control, RA Guard and Layer 2 protections',source:'DevOps Simplified',kind:'lab',noteBn:'Storm control কনফিগার করা হয়েছে; RA Guard-এর ল্যাব নেই।',noteEn:'Storm control is configured; RA Guard has no lab.'}
  ],
  'v2-ai': [
    {id:'L7Bjk1YZd1M',title:'Agentic AI in network operations',source:'DevOps Simplified',kind:'lesson'},
    {id:'kwJQ8reCWPQ',title:'Prompts for generative AI in network operations',source:'DevOps Simplified',kind:'lesson'},
    {id:'1os40IBIMqo',title:'Device, cloud, controller and code-based management',source:'DevOps Simplified',kind:'lesson'},
    {id:'FWR9lo3VMUs',title:'The CCNA AI Domain: What You Actually Need to Know',source:'Learn with Cisco',kind:'lesson'}
  ],
  'v2-ansible': [
    {id:'I5N1oeFhYdE',title:'Ansible for CCNA v2.0 with Cisco CML Free',source:'Learn with Cisco',kind:'lab'},
    {id:'a4MrL1WLp4Y',title:'Use Ansible to execute commands',source:'DevOps Simplified',kind:'lesson',noteBn:'বাস্তব ডেমো Linux host-এ; Cisco ডিভাইসের অংশটি illustrated।',noteEn:'The live demo uses Linux hosts; the Cisco device section is illustrated.'}
  ]
};
