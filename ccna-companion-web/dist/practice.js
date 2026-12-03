// Original, short study prompts mapped to the published CCNA v2.0 objectives.
// These are learning aids, not a replacement for the Cisco blueprint or a lab.
const V2_STUDY = {
  'v2-cables': {
    en:['Check link state, speed, duplex, errors, cable type and distance together. A link can be up while performance is poor.','Compare both interface ends, inspect counters, then replace or test the cable before changing configuration.'],
    bn:['লিংকের অবস্থা, speed, duplex, error, cable type ও দূরত্ব একসঙ্গে দেখো। লিংক up থাকলেও পারফরম্যান্স খারাপ হতে পারে।','দুই পাশের interface মিলিয়ে counters দেখো; configuration বদলানোর আগে cable পরীক্ষা করো।']
  },
  'v2-client': {
    en:['Diagnose from the client outward: address and prefix, gateway, DNS, link or Wi-Fi security, then reachability.','Test the local gateway before a remote address. An IP ping working while a name fails points toward DNS.'],
    bn:['ক্লায়েন্ট থেকে শুরু করো: address ও prefix, gateway, DNS, link বা Wi-Fi security, তারপর reachability।','দূরের ঠিকানার আগে local gateway পরীক্ষা করো। IP ping চলে কিন্তু নাম না চললে DNS দেখো।']
  },
  'v2-dhcp': {
    en:['A DHCPv4 failure may be on the client, server pool, or relay path. A different subnet normally needs a relay.','Check client lease, pool exclusions and leases, then the relay configuration and reachability.'],
    bn:['DHCPv4 সমস্যা client, server pool বা relay path—যেকোনো জায়গায় হতে পারে। ভিন্ন subnet-এ সাধারণত relay লাগে।','client lease, pool exclusion ও binding দেখো; তারপর relay configuration ও reachability যাচাই করো।']
  },
  'v2-operations': {
    en:['CDP and LLDP reveal neighboring devices and ports, which helps verify a topology. Logs and packet captures provide evidence of faults.','Compare neighbor output with the diagram, then use show commands, ping, traceroute and timestamps to isolate the fault.'],
    bn:['CDP ও LLDP প্রতিবেশী device ও port দেখায়; এতে topology যাচাই হয়। Log ও packet capture সমস্যা খোঁজার প্রমাণ দেয়।','neighbor output-এর সঙ্গে diagram মিলাও; show command, ping, traceroute ও timestamp দিয়ে fault আলাদা করো।']
  },
  'v2-rstp': {
    en:['Rapid PVST+ protects against Layer 2 loops. Root, designated and alternate roles determine forwarding paths.','Use PortFast on suitable edge ports; BPDU guard protects an edge port if it receives a BPDU. Verify before changing the root.'],
    bn:['Rapid PVST+ Layer 2 loop ঠেকায়। Root, designated ও alternate role forwarding path ঠিক করে।','উপযুক্ত edge port-এ PortFast দাও; BPDU পেলে BPDU guard সেই port রক্ষা করে। Root বদলানোর আগে যাচাই করো।']
  },
  'v2-ospf3': {
    en:['OSPFv3 provides OSPF routing for IPv6 in this objective. Neighbors must agree on key interface and area settings.','Check IPv6 addresses, area, router ID, interface state and neighbor output; then verify learned IPv6 routes.'],
    bn:['এই objective-এ OSPFv3 দিয়ে IPv6 routing শেখা লাগে। প্রতিবেশী router-এর interface ও area setting মিলতে হবে।','IPv6 address, area, router ID, interface state ও neighbor output দেখো; তারপর শেখা IPv6 route যাচাই করো।']
  },
  'v2-fhrp': {
    en:['HSRP and VRRP keep a default gateway available when a router fails. Read operational state rather than assuming a configured group is healthy.','Identify the active HSRP router or VRRP master and confirm the virtual gateway is reachable.'],
    bn:['HSRP ও VRRP router নষ্ট হলে default gateway সচল রাখতে সাহায্য করে। শুধু configuration নয়, operational status দেখো।','HSRP active router বা VRRP master চিহ্নিত করো এবং virtual gateway reachable কি না দেখো।']
  },
  'v2-aaa': {
    en:['AAA separates authentication, authorization and accounting. Local users can provide access when a remote server is unavailable.','For TACACS+ or RADIUS, verify server reachability, shared secret, method order and a safe local fallback.'],
    bn:['AAA-তে authentication, authorization ও accounting আলাদা। Remote server না থাকলে local user সহায়তা করতে পারে।','TACACS+ বা RADIUS-এ server reachability, shared secret, method order ও local fallback যাচাই করো।']
  },
  'v2-transfer': {
    en:['SCP and SFTP transfer files over encrypted SSH-based connections. Verify destination, credentials and available space first.','Practise copying a configuration or image in a supported lab, then verify the copied file and checksum if supplied.'],
    bn:['SCP ও SFTP SSH-ভিত্তিক encrypted connection-এ file পাঠায়। আগে destination, credentials ও ফাঁকা জায়গা দেখো।','উপযুক্ত lab-এ configuration বা image কপি করে file ও দেওয়া checksum যাচাই করো।']
  },
  'v2-dns': {
    en:['A maps a name to IPv4, AAAA to IPv6, CNAME to another name, MX to mail, NS to an authoritative name server, and PTR to reverse lookup.','Choose the failing service first, query its record type, then compare the answer with the intended target.'],
    bn:['A নামকে IPv4, AAAA IPv6, CNAME অন্য নাম, MX mail, NS authoritative name server এবং PTR reverse lookup-এ যুক্ত করে।','আগে কোন service ব্যর্থ তা বোঝো; তার record query করে কাঙ্ক্ষিত target-এর সঙ্গে মিলাও।']
  },
  'v2-layer2': {
    en:['Storm control limits excessive broadcast or other configured traffic. RA Guard blocks unwanted IPv6 router advertisements on suitable ports.','Keep DHCP snooping, DAI and port security in the same Layer 2 security review; verify trusted ports carefully.'],
    bn:['Storm control অতিরিক্ত broadcast বা নির্ধারিত traffic সীমিত করে। RA Guard উপযুক্ত port-এ অনাকাঙ্ক্ষিত IPv6 router advertisement আটকায়।','একই Layer 2 review-তে DHCP snooping, DAI ও port security রাখো; trusted port সতর্কভাবে যাচাই করো।']
  },
  'v2-ai': {
    en:['An AI assistant may summarize evidence or recommend steps, but a person must validate output before changing a network.','Write prompts with approved data, a clear task, constraints and output format. Do not paste secrets or sensitive customer data.'],
    bn:['AI assistant প্রমাণ সারাংশ বা পরামর্শ দিতে পারে; network বদলানোর আগে মানুষকে output যাচাই করতে হবে।','অনুমোদিত data, স্পষ্ট কাজ, সীমা ও output format দিয়ে prompt লেখো। Secret বা সংবেদনশীল customer data দিও না।']
  },
  'v2-ansible': {
    en:['Ansible uses an inventory to identify managed devices and a playbook or command task to run repeatable operations.','In a lab, begin with a read-only show command, check the output, and target only the intended devices.'],
    bn:['Ansible inventory-তে পরিচালিত device-এর তালিকা থাকে; playbook বা command task দিয়ে বারবার একই কাজ করা যায়।','Lab-এ আগে read-only show command চালাও, output যাচাই করো এবং সঠিক device-ই target করো।']
  }
};

const QUESTIONS = [
  {id:'q-cables',topic:'v2-cables',answer:1,en:['A link is up but has many late collisions. What should you check first?',['DNS records','Duplex settings at both ends','OSPF area'],'A duplex mismatch can cause late collisions and poor performance.'],bn:['লিংক up, কিন্তু late collision অনেক। আগে কী দেখবে?',['DNS record','দুই পাশের duplex setting','OSPF area'],'Duplex mismatch-এ late collision ও খারাপ performance হতে পারে।']},
  {id:'q-client',topic:'v2-client',answer:2,en:['A client can ping 8.8.8.8 but cannot open a site by name. Which service is the likely starting point?',['STP','LACP','DNS'],'IP reachability works; name resolution is the next check.'],bn:['Client 8.8.8.8 ping করতে পারে, কিন্তু নাম দিয়ে site খুলতে পারে না। আগে কোন service দেখবে?',['STP','LACP','DNS'],'IP reachability কাজ করছে; এরপর name resolution দেখো।']},
  {id:'q-dhcp',topic:'v2-dhcp',answer:0,en:['A client subnet has no local DHCP server. Which device function forwards DHCP requests to a remote server?',['DHCP relay','DNS CNAME','PortFast'],'A DHCP relay forwards client requests across subnets.'],bn:['Client subnet-এ DHCP server নেই। দূরের server-এ request কোন function পাঠায়?',['DHCP relay','DNS CNAME','PortFast'],'DHCP relay subnet পেরিয়ে client request পাঠায়।']},
  {id:'q-operations',topic:'v2-operations',answer:1,en:['Which pair helps compare discovered neighbors with a topology diagram?',['NAT and PAT','CDP and LLDP','SNMP and DNS'],'CDP and LLDP report directly connected neighbors and ports.'],bn:['Topology diagram-এর সঙ্গে neighbor মিলাতে কোন জোড়া কাজে লাগে?',['NAT ও PAT','CDP ও LLDP','SNMP ও DNS'],'CDP ও LLDP সরাসরি যুক্ত neighbor এবং port জানায়।']},
  {id:'q-rstp',topic:'v2-rstp',answer:2,en:['A PortFast edge port receives a BPDU. Which protection can disable that port?',['Root bridge primary','OSPFv3','BPDU guard'],'BPDU guard protects an edge port when a BPDU appears.'],bn:['PortFast edge port-এ BPDU এসেছে। কোন protection port বন্ধ করতে পারে?',['Root bridge primary','OSPFv3','BPDU guard'],'Edge port-এ BPDU এলে BPDU guard রক্ষা করে।']},
  {id:'q-ospf3',topic:'v2-ospf3',answer:0,en:['Which protocol is in the v2.0 objective for single-area IPv6 OSPF?',['OSPFv3','RIPv2','EIGRP for IPv4'],'The published objective includes OSPFv3 for IPv6.'],bn:['Single-area IPv6 OSPF-এর জন্য v2.0 objective-এ কোন protocol আছে?',['OSPFv3','RIPv2','IPv4 EIGRP'],'প্রকাশিত objective-এ IPv6-এর জন্য OSPFv3 আছে।']},
  {id:'q-fhrp',topic:'v2-fhrp',answer:1,en:['What is the forwarding router called in a healthy VRRP group?',['Designated router','Master','Root bridge'],'The VRRP master handles the virtual gateway.'],bn:['সুস্থ VRRP group-এ forwarding router-কে কী বলে?',['Designated router','Master','Root bridge'],'VRRP master virtual gateway পরিচালনা করে।']},
  {id:'q-aaa',topic:'v2-aaa',answer:2,en:['A remote AAA server is unreachable. Which prepared option can preserve management access?',['Remove all usernames','Disable SSH','Local user fallback'],'A tested local fallback can preserve authorized access during server failure.'],bn:['Remote AAA server পাওয়া যাচ্ছে না। কোন প্রস্তুতি management access রাখতে পারে?',['সব username মুছে দাও','SSH বন্ধ করো','Local user fallback'],'পরীক্ষিত local fallback server ব্যর্থ হলেও অনুমোদিত access রাখতে পারে।']},
  {id:'q-transfer',topic:'v2-transfer',answer:0,en:['Which option is a secure SSH-based file transfer method?',['SCP','TFTP','Plain FTP'],'SCP transfers files through SSH.'],bn:['কোনটি SSH-ভিত্তিক নিরাপদ file transfer পদ্ধতি?',['SCP','TFTP','সাধারণ FTP'],'SCP SSH দিয়ে file পাঠায়।']},
  {id:'q-dns',topic:'v2-dns',answer:2,en:['Mail for example.com goes to the wrong server. Which DNS record should you inspect?',['PTR','AAAA','MX'],'MX records direct mail delivery for a domain.'],bn:['example.com-এর mail ভুল server-এ যায়। কোন DNS record দেখবে?',['PTR','AAAA','MX'],'MX record domain-এর mail delivery নির্দেশ করে।']},
  {id:'q-layer2',topic:'v2-layer2',answer:1,en:['Which feature can block unwanted IPv6 router advertisements on an access port?',['DAI','RA Guard','NAT'],'RA Guard filters router advertisements on suitable ports.'],bn:['Access port-এ অনাকাঙ্ক্ষিত IPv6 router advertisement কোন feature আটকাতে পারে?',['DAI','RA Guard','NAT'],'উপযুক্ত port-এ RA Guard router advertisement filter করে।']},
  {id:'q-ai',topic:'v2-ai',answer:0,en:['Which prompt is safer for an AI network assistant?',['Summarize approved redacted logs and return a checklist','Here are all customer passwords; fix everything','Change production now without review'],'Use approved, redacted data and request a reviewable output.'],bn:['AI network assistant-এর জন্য কোন prompt নিরাপদ?',['অনুমোদিত, গোপন তথ্য বাদ দেওয়া log থেকে checklist দাও','সব customer password দিলাম; সব ঠিক করো','যাচাই ছাড়া production বদলাও'],'অনুমোদিত ও সংবেদনশীল তথ্য বাদ দেওয়া data দিয়ে যাচাইযোগ্য output চাও।']},
  {id:'q-ansible',topic:'v2-ansible',answer:2,en:['In Ansible, what identifies the devices a command should target?',['DNS MX record','STP root','Inventory'],'The inventory lists managed hosts or groups.'],bn:['Ansible-এ command কোন device-এ চলবে তা কী দিয়ে চিহ্নিত হয়?',['DNS MX record','STP root','Inventory'],'Inventory-তে managed host বা group থাকে।']}
];
