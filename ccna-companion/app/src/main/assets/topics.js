// Ordered to follow the public Jeremy's IT Lab study-note sequence.
const TOPICS = `
Networking Devices|network-devices|fundamentals
Interfaces and Cables|interfaces-cables|fundamentals
OSI Model and TCP/IP Suite|osi-model|fundamentals
Intro to the CLI|intro-cli|fundamentals
Ethernet LAN Switching 1|ethernet-lan-1|switching
Ethernet LAN Switching 2|ethernet-lan-2|switching
IPv4 Addressing 1|ipv4-1|fundamentals
IPv4 Addressing 2|ipv4-2|fundamentals
Switch Interfaces|switch-interfaces|switching
The IPv4 Header|ipv4-header|fundamentals
Routing Fundamentals|routing-fundamentals|routing
Static Routing|static-routing|routing
Life of a Packet|life-of-packet|fundamentals
Subnetting 1|subnetting-1|fundamentals
Subnetting 2|subnetting-2|fundamentals
Subnetting VLSM|subnetting-vlsm|fundamentals
VLANs 1|vlan-1|switching
VLANs 2|vlan-2|switching
VLANs 3|vlan-3|switching
DTP / VTP|dtp-vtp|switching
Spanning Tree Protocol 1|stp-1|switching
Spanning Tree Protocol 2|stp-2|switching
Rapid Spanning Tree Protocol|rstp|switching
EtherChannel|etherchannel|switching
Dynamic Routing|dynamic-routing|routing
RIP / EIGRP|rip-eigrp|routing
OSPF 1|ospf-1|routing
OSPF 2|ospf-2|routing
OSPF 3|ospf-3|routing
First Hop Redundancy Protocol|fhrp|routing
TCP and UDP|tcp-udp|fundamentals
IPv6 1|ipv6-1|fundamentals
IPv6 2|ipv6-2|fundamentals
IPv6 3|ipv6-3|fundamentals
Standard ACL|standard-acl|security
Extended ACL|extended-acl|security
CDP and LLDP|cdp-lldp|switching
NTP|ntp|services
DNS|dns|services
DHCP|dhcp|services
SNMP|snmp|services
Syslog|syslog|services
SSH|ssh|security
FTP and TFTP|ftp-tftp|services
NAT Static|nat-static|services
NAT Dynamic|nat-dynamic|services
QoS Voice VLAN|qos-voice|services
Quality of Service|qos|services
Security Fundamentals|security-fundamentals|security
Port Security|port-security|security
DHCP Snooping|dhcp-snooping|security
Dynamic ARP Inspection|dai|security
LAN Architectures|lan-architectures|fundamentals
WAN Architectures|wan-architectures|fundamentals
Virtualization and Cloud|virtualization-cloud|fundamentals
Containers|virtualization-containers|fundamentals
VRF|virtualization-vrf|fundamentals
Wireless Fundamentals|wireless-fundamentals|wireless
Wireless Architectures|wireless-architectures|wireless
Wireless Security|wireless-security|wireless
Wireless Configuration|wireless-config|wireless
Network Automation|network-automation|automation
JSON, XML and YAML|json-xml-yaml|automation
REST APIs|rest-apis|automation
Software Defined Networking|sdn|automation
Ansible, Puppet and Chef|ansible-puppet-chef|automation
CCNA Complete Cheatsheet|ccna-cheatsheet|review
`.trim().split('\n').map((line,index)=>{const [title,slug,domain]=line.split('|');return {id:'base-'+index,title,slug,domain};});

// Supplement cards map older lessons to explicit CCNA v2.0 objectives.
const EXTRAS = [
 {id:'v2-cables',after:'interfaces-cables',objective:'1.1',en:'Diagnose cable distance, signal and pinout',bn:'কেবলের distance, signal ও pinout সমস্যা নির্ণয়'},
 {id:'v2-client',after:'ipv4-2',objective:'1.3–1.6',en:'Troubleshoot IPv4, IPv6 and client connectivity',bn:'IPv4, IPv6 ও client connectivity সমস্যা নির্ণয়'},
 {id:'v2-dhcp',after:'dhcp',objective:'1.7',en:'Configure and troubleshoot DHCPv4 server',bn:'DHCPv4 server configure ও troubleshoot'},
 {id:'v2-operations',after:'cdp-lldp',objective:'2.3–2.4',en:'Validate topology and read logs or packet captures',bn:'Topology যাচাই, logs ও packet capture পড়া'},
 {id:'v2-rstp',after:'rstp',objective:'2.5',en:'Configure Rapid PVST+ protections',bn:'Rapid PVST+ protection configure'},
 {id:'v2-ospf3',after:'ospf-3',objective:'3.3',en:'Configure single-area OSPFv3 for IPv6',bn:'IPv6-এর single-area OSPFv3 configure'},
 {id:'v2-fhrp',after:'fhrp',objective:'3.4',en:'Interpret HSRP and VRRP operational status',bn:'HSRP ও VRRP status বুঝে সমস্যা খোঁজা'},
 {id:'v2-aaa',after:'security-fundamentals',objective:'4.1',en:'Configure TACACS+ and RADIUS AAA clients',bn:'TACACS+ ও RADIUS AAA client configure'},
 {id:'v2-transfer',after:'ftp-tftp',objective:'4.2',en:'Transfer configuration and software with SFTP/SCP',bn:'SFTP/SCP দিয়ে configuration ও software transfer'},
 {id:'v2-dns',after:'dns',objective:'4.4',en:'Diagnose A, AAAA, CNAME, MX, NS and PTR records',bn:'A, AAAA, CNAME, MX, NS ও PTR record সমস্যা নির্ণয়'},
 {id:'v2-layer2',after:'dai',objective:'4.7',en:'Configure storm control and RA Guard',bn:'storm control ও RA Guard configure'},
 {id:'v2-ai',after:'network-automation',objective:'5.1–5.3',en:'Agentic AI, prompting and management models',bn:'Agentic AI, prompt ও management পদ্ধতি'},
 {id:'v2-ansible',after:'ansible-puppet-chef',objective:'5.5',en:'Use Ansible to execute commands',bn:'Ansible দিয়ে command চালানো'}
];

const BLUEPRINT_URL='https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf';
