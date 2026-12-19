{%- comment -%} Společný obsah llms.txt a llms-full.txt (anglicky, data z _data/program.json a _data/texts.yml). {%- endcomment -%}
{%- assign t = site.data.texts.en -%}{%- assign i = site.data.program.info -%}
{%- assign today = site.time | date: "%Y-%m-%d" -%}
# cijam.cz: Tuesday Contact Improvisation Jam in Prague (Available Collective & Kmen)

> Weekly contact improvisation dance jam in Prague, every Tuesday {% include info.html k="time" %}, at {{ i.place }}. Organized by {% for o in site.organizers %}{{ o.name }}{% unless forloop.last %} and {% endunless %}{% endfor %}. No registration needed, beginners welcome. The website is in Czech (https://cijam.cz/) and English (https://cijam.cz/en/).

## Key facts

- When: every Tuesday, {% include info.html k="time" %} (Europe/Prague), season {{ i.start }} to {{ i.end }}
- Where: {{ i.place }}, Czech Republic (map: https://mapy.cz/zakladni?q={{ i.place | url_encode }})
- Contribution: {{ site.data.program.info_en.price | default: i.price }}
- Registration: not needed, just come on time
- Facilitators: {{ site.data.program.info_en.hosts | default: i.hosts }}
- Organizers: {% for o in site.organizers %}{{ o.name }} ({{ o.url }}){% unless forloop.last %}, {% endunless %}{% endfor %}
{%- if i.contact != "" %}
- Contact: {{ i.contact }}
{%- endif %}
- Each jam is either silent (no music), with live music (a musician plays in the room) or with a playlist.

## Program (upcoming Tuesdays)

Updated {{ site.data.program.updated | date: "%-d %b %Y" }}. Always check https://cijam.cz/ for the current state.

{% for d in site.data.program.program %}{% if d[0] >= today %}- {{ d[0] }} (Tuesday): {% assign jam = d[1] %}{% include jam-line.html e=jam %}
{% endif %}{% endfor %}
## How the evening goes

{% for s in t.flow %}- {% include info.html k=s.time %}: {{ s.title }}. {{ s.text }}
{% endfor %}
## About us

{% for para in t.us_history %}{{ para }}

{% endfor %}{{ t.us_members_label }} of Available Collective: {{ t.us_members }}

{{ t.kmen_text }}

## Courses

{% for c in t.courses %}- {{ c.name }} ({{ c.text }}): {{ c.url }}
{% endfor %}
## Links

- [Program and info (Czech)](https://cijam.cz/)
- [Program and info (English)](https://cijam.cz/en/)
- [Jam guidelines (Czech)](https://cijam.cz/guidelines.html), [English](https://cijam.cz/en/guidelines.html), [PDF](https://cijam.cz/guidelines.pdf)
- [Calendar feed with all jams (iCal)](https://cijam.cz/jamy.ics)
- [Program as JSON](https://cijam.cz/program.json)
{%- unless include.full %}
- [Full text including guidelines](https://cijam.cz/llms-full.txt)
{%- endunless %}
